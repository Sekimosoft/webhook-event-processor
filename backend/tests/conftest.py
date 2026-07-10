import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from app.services.dedup import dedup_store
from app.services.executions import execution_store


@pytest.fixture(autouse=True)
def clear_stores():
    dedup_store.clear()
    execution_store.clear()
    yield
    dedup_store.clear()
    execution_store.clear()


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


def _envelope(**overrides):
    base = {
        "eventId": "evt-test-001",
        "eventType": "crm.lead.created",
        "correlationId": "corr-test-001",
        "occurredAt": "2026-07-10T08:00:00Z",
        "payload": {"leadId": "lead-001"},
    }
    base.update(overrides)
    return base
