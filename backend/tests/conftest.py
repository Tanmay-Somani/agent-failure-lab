"""Test fixtures: isolated temporary SQLite database and unpaced execution."""

from __future__ import annotations

import os
import sys
import tempfile
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

_TMP_DIR = tempfile.mkdtemp(prefix="agent_failure_lab_test_")
os.environ["DB_PATH"] = str(Path(_TMP_DIR) / "test.db")
os.environ["SIMULATION_PACE_SECONDS"] = "0"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

import database  # noqa: E402
import main as app_module  # noqa: E402


@pytest.fixture(autouse=True)
def fresh_database():
    database.engine.dispose()
    database.Base.metadata.drop_all(bind=database.engine)
    database.init_db()
    yield
    database.engine.dispose()


@pytest.fixture
def client():
    with TestClient(app_module.app) as test_client:
        yield test_client
