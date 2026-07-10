from enum import StrEnum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class StepStatus(StrEnum):
    SUCCESS = "success"
    FAILED = "failed"
    SKIPPED = "skipped"


class ExecutionStatus(StrEnum):
    SUCCESS = "success"
    RETRYABLE_FAILURE = "retryable_failure"
    PERMANENT_FAILURE = "permanent_failure"
    DUPLICATE = "duplicate"


SUPPORTED_EVENT_TYPES = frozenset(
    {
        "crm.lead.created",
        "billing.subscription.updated",
        "support.ticket.created",
    }
)


class EventEnvelope(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    event_id: str = Field(alias="eventId", min_length=1)
    event_type: str = Field(alias="eventType", min_length=1)
    correlation_id: str = Field(alias="correlationId", min_length=1)
    occurred_at: str = Field(alias="occurredAt", min_length=1)
    payload: dict[str, Any] = Field(default_factory=dict)


class ProcessStep(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    name: str
    status: StepStatus
    duration_ms: int
    detail: str
    attempt_count: int = Field(default=1, alias="attemptCount")


class ProcessEventResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    execution_id: str = Field(alias="executionId")
    event_id: str = Field(alias="eventId")
    correlation_id: str = Field(alias="correlationId")
    event_type: str = Field(alias="eventType")
    status: ExecutionStatus
    duplicate: bool = False
    replayed: bool = False
    route_target: str | None = Field(default=None, alias="routeTarget")
    steps: list[ProcessStep]
    error: str | None = None


class ReplayEventResponse(ProcessEventResponse):
    pass


class SampleScenario(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    label_en: str = Field(alias="labelEn")
    label_ja: str = Field(alias="labelJa")
    description_en: str = Field(alias="descriptionEn")
    description_ja: str = Field(alias="descriptionJa")
    envelope: EventEnvelope


class SampleScenariosResponse(BaseModel):
    scenarios: list[SampleScenario]
