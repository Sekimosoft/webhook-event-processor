from app.models.schemas import EventEnvelope


def validate_envelope(envelope: EventEnvelope, locale: str = "en") -> list[dict[str, str]]:
    issues: list[dict[str, str]] = []

    if not envelope.event_id.strip():
        issues.append(_issue("eventId", _msg("Event ID is required.", "イベントIDは必須です。", locale)))
    if not envelope.correlation_id.strip():
        issues.append(
            _issue("correlationId", _msg("Correlation ID is required.", "相関IDは必須です。", locale))
        )
    if not envelope.occurred_at.strip():
        issues.append(_issue("occurredAt", _msg("Occurred-at timestamp is required.", "発生時刻は必須です。", locale)))
    if envelope.payload is None or not isinstance(envelope.payload, dict):
        issues.append(_issue("payload", _msg("Payload must be a JSON object.", "ペイロードはJSONオブジェクトである必要があります。", locale)))

    return issues


def _issue(field: str, message: str) -> dict[str, str]:
    return {"field": field, "message": message}


def _msg(en: str, ja: str, locale: str) -> str:
    return ja if locale == "ja" else en
