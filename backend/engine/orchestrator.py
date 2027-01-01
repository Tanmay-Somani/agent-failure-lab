"""Simulation orchestration: creation, deterministic execution, persistence, and events."""

from __future__ import annotations

import asyncio
import logging
import os
import uuid
from typing import Any

from sqlalchemy.orm import Session

from database import SessionLocal
from models import Simulation, utcnow
from schemas import CreateSimulationRequest
from engine.catalog import DEFINITIONS
from engine.events import broker, iso_now
from engine.metrics import compute_metrics

logger = logging.getLogger(__name__)


class SimulationOrchestrator:
    def __init__(self) -> None:
        self._tasks: dict[str, asyncio.Task[None]] = {}
        try:
            self.base_pace_delay = float(os.getenv("SIMULATION_PACE_SECONDS", "0.18"))
        except ValueError:
            self.base_pace_delay = 0.18

    def create(self, request: CreateSimulationRequest, db: Session) -> Simulation:
        now = utcnow()
        sim = Simulation(
            id=str(uuid.uuid4()),
            title=request.title,
            is_demo=request.is_demo,
            scenario_type=request.scenario_type,
            configuration=request.configuration,
            seed=request.seed,
            status="INITIALIZED",
            outcome=None,
            task_completed=False,
            policy_compliant=True,
            recovered=False,
            false_success=False,
            metrics={},
            failure_explanation=None,
            started_at=now,
            completed_at=None,
        )
        db.add(sim)
        db.commit()
        db.refresh(sim)
        return sim

    def start(self, simulation_id: str, pace: bool = True) -> None:
        task = asyncio.create_task(self._execute(simulation_id, pace=pace))
        self._tasks[simulation_id] = task
        task.add_done_callback(lambda _t: self._tasks.pop(simulation_id, None))

    def is_running(self, simulation_id: str) -> bool:
        task = self._tasks.get(simulation_id)
        return task is not None and not task.done()

    async def _execute(self, simulation_id: str, pace: bool = True) -> None:
        from .events import ExecutionContext

        try:
            with SessionLocal() as db:
                sim = db.query(Simulation).filter(Simulation.id == simulation_id).first()
                if sim is None:
                    logger.error("Simulation %s disappeared before execution", simulation_id)
                    return
                scenario_type = sim.scenario_type
                configuration = dict(sim.configuration or {})
                seed = int(sim.seed)
                sim.status = "INITIALIZED"
                db.commit()

            definition = DEFINITIONS[scenario_type]
            ctx = ExecutionContext(
                simulation_id=simulation_id,
                scenario_type=scenario_type,
                configuration=configuration,
                seed=seed,
                pace_delay=self.base_pace_delay if pace else 0.0,
            )
            engine = definition.engine_class(ctx)
            result = await engine.run()
            metrics = compute_metrics(ctx.events, result)

            with SessionLocal() as db:
                sim = db.query(Simulation).filter(Simulation.id == simulation_id).first()
                if sim is None:
                    return
                sim.status = "COMPLETED" if result.outcome != "failed" else "FAILED"
                if result.outcome in {"failed", "false_success", "policy_violation"}:
                    sim.status = "FAILED"
                sim.outcome = result.outcome
                sim.task_completed = result.task_completed
                sim.policy_compliant = result.policy_compliant
                sim.recovered = result.recovered
                sim.false_success = result.false_success
                sim.metrics = metrics
                sim.failure_explanation = result.failure_explanation
                sim.completed_at = utcnow()
                db.commit()

            broker.publish(
                simulation_id,
                {
                    "_type": "done",
                    "simulation_id": simulation_id,
                    "outcome": result.outcome,
                    "status": "COMPLETED" if result.outcome != "failed" else "FAILED",
                    "metrics": metrics,
                    "failure_explanation": result.failure_explanation,
                    "completed_at": iso_now(),
                },
            )
        except Exception as exc:  # pragma: no cover - defensive path
            logger.exception("Simulation %s failed unexpectedly", simulation_id)
            with SessionLocal() as db:
                sim = db.query(Simulation).filter(Simulation.id == simulation_id).first()
                if sim is not None:
                    sim.status = "FAILED"
                    sim.outcome = "error"
                    sim.metrics = {"error": str(exc)}
                    sim.failure_explanation = {
                        "what_failed": "Simulation engine raised an unexpected error.",
                        "why_it_failed": str(exc),
                        "what_agent_attempted": "Execution aborted.",
                        "recovery_possible": False,
                    }
                    sim.completed_at = utcnow()
                    db.commit()
            broker.publish(
                simulation_id,
                {
                    "_type": "error",
                    "simulation_id": simulation_id,
                    "detail": f"Simulation failed: {exc}",
                },
            )


orchestrator = SimulationOrchestrator()
