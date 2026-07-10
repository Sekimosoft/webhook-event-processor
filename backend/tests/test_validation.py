from app.models.schemas import EventEnvelope
from app.validation.envelope import validate_envelope


def test_validate_envelope_success():
    envelope = EventEnvelope(
        eventId="evt-1",
        eventType="crm.lead.created",
        correlationId="corr-1",
        occurredAt="2026-07-10T08:00:00Z",
        payload={"leadId": "lead-1"},
    )
    assert validate_envelope(envelope) == []


def test_validate_envelope_japanese_messages():
    envelope = EventEnvelope.model_construct(
        event_id="",
        event_type="crm.lead.created",
        correlation_id="corr-1",
        occurred_at="2026-07-10T08:00:00Z",
        payload={},
    )
    issues = validate_envelope(envelope, locale="ja")
    assert any("イベントID" in issue["message"] for issue in issues)
