"""FastAPI application entry point for Agent Failure Lab."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api import analytics, scenarios, simulations
from database import check_db_health, init_db
from schemas import HealthResponse


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Agent Failure Lab API",
    description="Deterministic simulation engine for AI agent reliability and failure analysis.",
    version="1.0.0",
    lifespan=lifespan,
)

raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
if "*" not in allowed_origins:
    allowed_origins.extend(["https://*.vercel.app"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"https://.*\.vercel\.app" if "*" not in allowed_origins else None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Accel-Buffering"],
)

app.include_router(scenarios.router)
app.include_router(simulations.router)
app.include_router(analytics.router)


@app.get("/health", response_model=HealthResponse, tags=["health"])
async def health() -> HealthResponse:
    db_ok = check_db_health()
    return HealthResponse(
        status="ok" if db_ok else "degraded",
        service="agent-failure-lab-api",
        database="connected" if db_ok else "unavailable",
        version="1.0.0",
    )
