import json

from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, Request
from pydantic import ValidationError

from app.config import get_settings
from app.models.schemas import (
    EventEnvelope,
    ExecutionStatus,
    ProcessEventResponse,
    ProcessStep,
    ReplayEventResponse,
    SampleScenario,
    SampleScenariosResponse,
    StepStatus,
)
from app.services.processor import EventProcessor

router = APIRouter(prefix="/api/v1")


def _processor() -> EventProcessor:
    return EventProcessor(get_settings())


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "mode": "mock"}


@router.get("/sample-scenarios")
async def sample_scenarios() -> SampleScenariosResponse:
    now = datetime.now(UTC).isoformat()
    return SampleScenariosResponse(
        scenarios=[
            SampleScenario(
                id="success",
                labelEn="Success",
                labelJa="成功",
                descriptionEn="Valid CRM lead event processed end-to-end.",
                descriptionJa="有効なCRMリードイベントを端到端で処理します。",
                envelope=EventEnvelope(
                    eventId="evt-success-001",
                    eventType="crm.lead.created",
                    correlationId="corr-success-001",
                    occurredAt=now,
                    payload={"leadId": "lead-northwind-001", "source": "demo-form"},
                ),
            ),
            SampleScenario(
                id="duplicate",
                labelEn="Duplicate",
                labelJa="重複",
                descriptionEn="Re-use the same event ID after a successful run.",
                descriptionJa="成功後に同じイベントIDを再利用します。",
                envelope=EventEnvelope(
                    eventId="evt-dup-shared",
                    eventType="billing.subscription.updated",
                    correlationId="corr-dup-001",
                    occurredAt=now,
                    payload={"subscriptionId": "sub-pro-monthly", "state": "active"},
                ),
            ),
            SampleScenario(
                id="retryable",
                labelEn="Retryable failure",
                labelJa="再試行可能な失敗",
                descriptionEn="Handler unavailable on first attempt — replay to succeed.",
                descriptionJa="初回はハンドラ不可用 — リプレイで成功。",
                envelope=EventEnvelope(
                    eventId=f"evt-retry-{int(datetime.now(UTC).timestamp())}",
                    eventType="support.ticket.created",
                    correlationId="corr-retry-001",
                    occurredAt=now,
                    payload={"ticketId": "ticket-1001", "notes": "retry-demo"},
                ),
            ),
            SampleScenario(
                id="permanent",
                labelEn="Permanent failure",
                labelJa="恒久的な失敗",
                descriptionEn="Blocked payload — replay will not recover.",
                descriptionJa="ブロックされたペイロード — リプレイ不可。",
                envelope=EventEnvelope(
                    eventId=f"evt-blocked-{int(datetime.now(UTC).timestamp())}",
                    eventType="crm.lead.created",
                    correlationId="corr-blocked-001",
                    occurredAt=now,
                    payload={"leadId": "lead-blocked", "demoMode": "blocked"},
                ),
            ),
        ]
    )


@router.post("/events/process", response_model=ProcessEventResponse)
async def process_event(request: Request, locale: str = "en") -> ProcessEventResponse:
    content_type = request.headers.get("content-type")
    raw = await request.body()

    try:
        payload = json.loads(raw.decode("utf-8") if raw else "{}")
        envelope = EventEnvelope.model_validate(payload)
    except (json.JSONDecodeError, ValidationError) as exc:
        raise HTTPException(status_code=422, detail="Invalid event envelope.") from exc

    return _processor().process(
        envelope,
        locale=locale,
        raw_body_size=len(raw),
        content_type=content_type,
    )


@router.post("/events/{execution_id}/replay", response_model=ReplayEventResponse)
async def replay_event(execution_id: str) -> ReplayEventResponse:
    try:
        return _processor().replay(execution_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="Execution not found.") from None
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
