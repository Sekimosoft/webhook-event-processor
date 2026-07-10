import pytest


@pytest.mark.asyncio
async def test_health(client):
    response = await client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_valid_event_success(client):
    response = await client.post(
        "/api/v1/events/process",
        json=_envelope(),
        headers={"Content-Type": "application/json"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["routeTarget"] == "crm-lead-handler"
    assert any(step["name"] == "process_handler" for step in data["steps"])


@pytest.mark.asyncio
async def test_invalid_envelope(client):
    response = await client.post(
        "/api/v1/events/process",
        json=_envelope(eventId="   "),
        headers={"Content-Type": "application/json"},
    )
    data = response.json()
    assert data["status"] == "permanent_failure"


@pytest.mark.asyncio
async def test_unsupported_content_type(client):
    response = await client.post(
        "/api/v1/events/process",
        json=_envelope(),
        headers={"Content-Type": "text/plain"},
    )
    data = response.json()
    assert data["status"] == "permanent_failure"
    assert "Content-Type" in (data["error"] or "")


@pytest.mark.asyncio
async def test_oversized_payload(client, monkeypatch):
    monkeypatch.setenv("MAX_PAYLOAD_BYTES", "10")
    from app.config import get_settings

    get_settings.cache_clear()
    large = _envelope(payload={"data": "x" * 100})
    response = await client.post(
        "/api/v1/events/process",
        json=large,
        headers={"Content-Type": "application/json"},
    )
    get_settings.cache_clear()
    data = response.json()
    assert data["status"] == "permanent_failure"


@pytest.mark.asyncio
async def test_unknown_event_type(client):
    response = await client.post(
        "/api/v1/events/process",
        json=_envelope(eventType="unknown.event"),
        headers={"Content-Type": "application/json"},
    )
    data = response.json()
    assert data["status"] == "permanent_failure"


@pytest.mark.asyncio
async def test_duplicate_event(client):
    body = _envelope(eventId="evt-dup-001")
    first = await client.post(
        "/api/v1/events/process",
        json=body,
        headers={"Content-Type": "application/json"},
    )
    assert first.json()["status"] == "success"
    second = await client.post(
        "/api/v1/events/process",
        json=body,
        headers={"Content-Type": "application/json"},
    )
    data = second.json()
    assert data["duplicate"] is True
    assert data["status"] == "duplicate"


@pytest.mark.asyncio
async def test_retryable_failure(client):
    response = await client.post(
        "/api/v1/events/process",
        json=_envelope(
            eventId="evt-retry-001",
            eventType="support.ticket.created",
            payload={"ticketId": "t-1", "notes": "retry-demo"},
        ),
        headers={"Content-Type": "application/json"},
    )
    data = response.json()
    assert data["status"] == "retryable_failure"


@pytest.mark.asyncio
async def test_permanent_failure(client):
    response = await client.post(
        "/api/v1/events/process",
        json=_envelope(payload={"demoMode": "blocked"}),
        headers={"Content-Type": "application/json"},
    )
    data = response.json()
    assert data["status"] == "permanent_failure"


@pytest.mark.asyncio
async def test_replay_success(client):
    failed = await client.post(
        "/api/v1/events/process",
        json=_envelope(
            eventId="evt-replay-001",
            eventType="support.ticket.created",
            payload={"ticketId": "t-2", "notes": "retry-demo"},
        ),
        headers={"Content-Type": "application/json"},
    )
    execution_id = failed.json()["executionId"]
    replay = await client.post(f"/api/v1/events/{execution_id}/replay")
    assert replay.status_code == 200
    assert replay.json()["status"] == "success"
    assert replay.json()["replayed"] is True


@pytest.mark.asyncio
async def test_sanitized_error_not_found(client):
    response = await client.post("/api/v1/events/missing-id/replay")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


from tests.conftest import _envelope  # noqa: E402
