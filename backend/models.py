"""SQLAlchemy ORM models for persisted simulations and events."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import Boolean, DateTime, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.types import TypeDecorator

from database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class JSONText(TypeDecorator[Any]):
    """Portable JSON column stored as text."""

    impl = Text
    cache_ok = True

    def process_bind_param(self, value: Any, dialect: Any) -> str | None:
        if value is None:
            return None
        return json.dumps(value, separators=(",", ":"), default=str)

    def process_result_value(self, value: str | None, dialect: Any) -> Any:
        if value is None:
            return None
        try:
            return json.loads(value)
        except (ValueError, TypeError):
            return None


class Simulation(Base):
    __tablename__ = "simulations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    title: Mapped[str | None] = mapped_column(String(200), nullable=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    scenario_type: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    configuration: Mapped[dict[str, Any]] = mapped_column(JSONText, nullable=False, default=dict)
    seed: Mapped[int] = mapped_column(Integer, nullable=False)

    status: Mapped[str] = mapped_column(String(32), nullable=False, default="INITIALIZED", index=True)
    outcome: Mapped[str | None] = mapped_column(String(48), nullable=True, index=True)

    task_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    policy_compliant: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    recovered: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    false_success: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    metrics: Mapped[dict[str, Any]] = mapped_column(JSONText, nullable=False, default=dict)
    failure_explanation: Mapped[dict[str, Any] | None] = mapped_column(JSONText, nullable=True)

    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class SimulationEvent(Base):
    __tablename__ = "simulation_events"
    __table_args__ = (
        UniqueConstraint("simulation_id", "sequence_number", name="uq_simulation_sequence"),
        Index("ix_events_simulation_sequence", "simulation_id", "sequence_number"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    simulation_id: Mapped[str] = mapped_column(
        String(36),
        nullable=False,
        index=True,
        # Use a plain FK string to avoid circular engine imports while keeping integrity.
    )
    sequence_number: Mapped[int] = mapped_column(Integer, nullable=False)

    node_id: Mapped[str] = mapped_column(String(96), nullable=False)
    node_type: Mapped[str] = mapped_column(String(48), nullable=False, default="reasoning")
    node_label: Mapped[str] = mapped_column(String(160), nullable=False, default="")
    parent_node_id: Mapped[str | None] = mapped_column(String(96), nullable=True)

    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    timestamp: Mapped[str] = mapped_column(String(64), nullable=False)

    input: Mapped[dict[str, Any] | None] = mapped_column(JSONText, nullable=True)
    decision: Mapped[str] = mapped_column(Text, nullable=False, default="")
    output: Mapped[Any] = mapped_column(JSONText, nullable=True)
    explanation: Mapped[str] = mapped_column(Text, nullable=False, default="")
    duration_ms: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
