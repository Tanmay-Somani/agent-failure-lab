"""Simulation creation, detail, events, SSE streaming, replay, and history endpoints."""

from __future__ import annotations

import asyncio
import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import Integer, asc, desc, func
from sqlalchemy.orm import Session

from database import SessionLocal, get_db
from engine.events import broker, load_events, replay_registry
from engine.orchestrator import orchestrator
from models import Simulation, SimulationEvent
from schemas import (
    CreateSimulationRequest,
    CreateSimulationResponse,
    HistoryResponse,
    ReplayControlRequest,
    ReplayResponse,
    SimulationDetail,
    SimulationEventResponse,
    SimulationSummary,
)

router = APIRouter(prefix="/api", tags=["simulations"])


def _to_summary(sim: Simulation) -> SimulationSummary:
    return SimulationSummary(
        id=sim.id,
        title=sim.title,
        is_demo=sim.is_demo,
        scenario_type=sim.scenario_type,
        configuration=sim.configuration or {},
        seed=sim.seed,
        status=sim.status,
        outcome=sim.outcome,
        task_completed=sim.task_completed,
        policy_compliant=sim.policy_compliant,
        recovered=sim.recovered,
        false_success=sim.false_success,
        metrics=sim.metrics or {},
        failure_explanation=sim.failure_explanation,
        started_at=sim.started_at,
        completed_at=sim.completed_at,
    )


def _sse(event: str, data: dict[str, Any]) -> str:
    return f"event: {event}\ndata: {json.dumps(data, separators=(',', ':'))}\n\n"


@router.post("/simulations", response_model=CreateSimulationResponse, status_code=201)
async def create_simulation(request: CreateSimulationRequest, db: Session = Depends(get_db)) -> CreateSimulationResponse:
    try:
        sim = orchestrator.create(request, db)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not create simulation: {exc}") from exc
    orchestrator.start(sim.id, pace=True)
    return CreateSimulationResponse(
        simulation_id=sim.id,
        status=sim.status,
        scenario_type=sim.scenario_type,
        seed=sim.seed,
        stream_url=f"/api/simulations/{sim.id}/stream",
        events_url=f"/api/simulations/{sim.id}/events",
        detail_url=f"/api/simulations/{sim.id}",
    )


@router.get("/simulations/{simulation_id}", response_model=SimulationDetail)
async def get_simulation(simulation_id: str, db: Session = Depends(get_db)) -> SimulationDetail:
    sim = db.query(Simulation).filter(Simulation.id == simulation_id).first()
    if sim is None:
        raise HTTPException(status_code=404, detail=f"Simulation '{simulation_id}' not found")
    events = [SimulationEventResponse(**event) for event in load_events(db, simulation_id)]
    return SimulationDetail(**_to_summary(sim).model_dump(), events=events)


@router.get("/simulations/{simulation_id}/events", response_model=list[SimulationEventResponse])
async def get_simulation_events(
    simulation_id: str,
    after_sequence: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> list[SimulationEventResponse]:
    sim = db.query(Simulation.id).filter(Simulation.id == simulation_id).first()
    if sim is None:
        raise HTTPException(status_code=404, detail=f"Simulation '{simulation_id}' not found")
    return [SimulationEventResponse(**event) for event in load_events(db, simulation_id, after_sequence)]


@router.get("/simulations/{simulation_id}/stream")
async def stream_simulation(
    simulation_id: str,
    after_sequence: int = Query(default=0, ge=0),
    speed: float = Query(default=1.0, ge=0.25, le=8.0),
    replay_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    sim = db.query(Simulation).filter(Simulation.id == simulation_id).first()
    if sim is None:
        raise HTTPException(status_code=404, detail=f"Simulation '{simulation_id}' not found")

    replay_session = replay_registry.get(replay_id, simulation_id) if replay_id else None
    if replay_id and replay_session is None:
        raise HTTPException(status_code=404, detail=f"Replay session '{replay_id}' not found for simulation '{simulation_id}'")

    async def event_generator():
        seen: set[int] = set()
        last_heartbeat = asyncio.get_event_loop().time()
        try:
            if replay_session is not None:
                # The stream's speed query parameter takes precedence for this connection.
                replay_session.speed = speed
                # Replay strictly reconstructs the persisted event trail; no new simulation is created.
                with SessionLocal() as replay_db:
                    events = load_events(replay_db, simulation_id, after_sequence)
                for event in events:
                    while replay_session.paused:
                        await asyncio.sleep(0.15)
                        if (asyncio.get_event_loop().time() - last_heartbeat) > 10:
                            yield ": heartbeat\n\n"
                            last_heartbeat = asyncio.get_event_loop().time()
                    await asyncio.sleep(0.30 / replay_session.speed)
                    yield _sse("simulation_event", event)
                with SessionLocal() as replay_db:
                    final = replay_db.query(Simulation).filter(Simulation.id == simulation_id).first()
                yield _sse(
                    "done",
                    {
                        "simulation_id": simulation_id,
                        "replay_id": replay_session.replay_id,
                        "outcome": final.outcome if final else None,
                        "metrics": final.metrics if final else {},
                        "failure_explanation": final.failure_explanation if final else None,
                        "replay": True,
                    },
                )
                return

            # Live stream: subscribe before catch-up so no events are missed.
            queue = broker.subscribe(simulation_id)
            try:
                with SessionLocal() as catchup_db:
                    backlog = load_events(catchup_db, simulation_id, after_sequence)
                for event in backlog:
                    seen.add(event["sequence_number"])
                    yield _sse("simulation_event", event)

                # If the simulation already finished before subscribing, emit completion now.
                with SessionLocal() as status_db:
                    current = status_db.query(Simulation).filter(Simulation.id == simulation_id).first()
                already_finished = current is not None and current.completed_at is not None and current.status != "INITIALIZED"
                if already_finished and current is not None:
                    yield _sse(
                        "done",
                        {
                            "simulation_id": simulation_id,
                            "outcome": current.outcome,
                            "status": current.status,
                            "metrics": current.metrics or {},
                            "failure_explanation": current.failure_explanation,
                        },
                    )
                    return

                while True:
                    try:
                        payload = await asyncio.wait_for(queue.get(), timeout=15.0)
                    except asyncio.TimeoutError:
                        yield ": heartbeat\n\n"
                        continue
                    if payload is None:
                        break
                    event_type = payload.get("_type")
                    if event_type == "done":
                        # Emit any trailing persisted events before the terminator.
                        with SessionLocal() as final_db:
                            trailing = load_events(final_db, simulation_id, max(seen, default=0))
                        for event in trailing:
                            if event["sequence_number"] not in seen:
                                seen.add(event["sequence_number"])
                                yield _sse("simulation_event", event)
                        yield _sse("done", payload)
                        break
                    if event_type == "error":
                        yield _sse("error", payload)
                        break
                    seq = int(payload.get("sequence_number", -1))
                    if seq in seen:
                        continue
                    seen.add(seq)
                    # Speed < 1 slows delivery; speed > 1 drains the queue faster.
                    if speed < 1.0:
                        await asyncio.sleep((1.0 - speed) * 0.25)
                    yield _sse("simulation_event", payload)
            finally:
                broker.unsubscribe(simulation_id, queue)
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            yield _sse("error", {"simulation_id": simulation_id, "detail": f"Stream error: {exc}"})

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
            "Access-Control-Expose-Headers": "X-Accel-Buffering",
        },
    )


@router.post("/simulations/{simulation_id}/replay", response_model=ReplayResponse, status_code=201)
async def create_replay(simulation_id: str, db: Session = Depends(get_db)) -> ReplayResponse:
    sim = db.query(Simulation).filter(Simulation.id == simulation_id).first()
    if sim is None:
        raise HTTPException(status_code=404, detail=f"Simulation '{simulation_id}' not found")
    total = db.query(func.count(SimulationEvent.id)).filter(SimulationEvent.simulation_id == simulation_id).scalar() or 0
    if total == 0:
        raise HTTPException(status_code=409, detail="Simulation has no recorded events to replay")
    session = replay_registry.create(simulation_id, int(total))
    replay_registry.cleanup()
    return ReplayResponse(
        replay_id=session.replay_id,
        simulation_id=simulation_id,
        stream_url=f"/api/simulations/{simulation_id}/stream?replay_id={session.replay_id}",
        total_events=int(total),
    )


@router.patch("/simulations/{simulation_id}/replay/{replay_id}", response_model=dict[str, Any])
async def control_replay(simulation_id: str, replay_id: str, request: ReplayControlRequest) -> dict[str, Any]:
    session = replay_registry.get(replay_id, simulation_id)
    if session is None:
        raise HTTPException(status_code=404, detail=f"Replay session '{replay_id}' not found")
    if request.action == "pause":
        session.paused = True
    elif request.action == "resume":
        session.paused = False
    elif request.action == "speed" and request.speed is not None:
        session.speed = request.speed
    elif request.action == "restart":
        session.paused = False
    return {"replay_id": session.replay_id, "paused": session.paused, "speed": session.speed, "status": "ok"}


@router.get("/history", response_model=HistoryResponse)
async def get_history(
    search: str | None = Query(default=None),
    scenario_type: str | None = Query(default=None),
    outcome: str | None = Query(default=None),
    sort_by: str = Query(default="started_at"),
    sort_order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> HistoryResponse:
    query = db.query(Simulation)
    if search:
        like = f"%{search.strip()}%"
        query = query.filter(
            (Simulation.id.ilike(like))
            | (Simulation.title.ilike(like))
            | (Simulation.scenario_type.ilike(like))
            | (Simulation.outcome.ilike(like))
        )
    if scenario_type and scenario_type != "all":
        query = query.filter(Simulation.scenario_type == scenario_type)
    if outcome and outcome != "all":
        query = query.filter(Simulation.outcome == outcome)

    column_map = {
        "started_at": Simulation.started_at,
        "scenario_type": Simulation.scenario_type,
        "outcome": Simulation.outcome,
        "duration": func.json_extract(Simulation.metrics, "$.duration_ms").cast(Integer),
    }
    column = column_map.get(sort_by, Simulation.started_at)
    order = asc(column) if sort_order.lower() == "asc" else desc(column)
    query = query.order_by(order, desc(Simulation.started_at))

    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return HistoryResponse(
        items=[_to_summary(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, (total + page_size - 1) // page_size),
    )

