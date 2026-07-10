import time
import uuid
from typing import Any

from app.config import Settings
from app.models.schemas import (
    EventEnvelope,
    ExecutionStatus,
    ProcessEventResponse,
    ProcessStep,
    StepStatus,
    SUPPORTED_EVENT_TYPES,
)
from app.services.dedup import DedupStore, dedup_store
from app.services.executions import ExecutionStore, execution_store
from app.services.handlers import HandlerError, process_routed_event, route_target
from app.validation.envelope import validate_envelope


class EventProcessor:
    def __init__(
        self,
        settings: Settings,
        dedup: DedupStore | None = None,
        executions: ExecutionStore | None = None,
    ):
        self._settings = settings
        self._dedup = dedup or dedup_store
        self._executions = executions or execution_store

    def process(
        self,
        envelope: EventEnvelope,
        *,
        locale: str = "en",
        raw_body_size: int = 0,
        content_type: str | None = None,
    ) -> ProcessEventResponse:
        execution_id = str(uuid.uuid4())
        steps: list[ProcessStep] = []

        cached = self._dedup.get(envelope.event_id)
        if cached is not None:
            duplicate = cached.model_copy(
                update={
                    "execution_id": execution_id,
                    "duplicate": True,
                    "status": ExecutionStatus.DUPLICATE,
                    "replayed": False,
                    "error": None,
                }
            )
            self._executions.put(execution_id, duplicate)
            return duplicate

        start = time.perf_counter()
        if content_type and "application/json" not in content_type.lower():
            steps.append(
                _step(
                    "validate_content_type",
                    StepStatus.FAILED,
                    "Content-Type must be application/json.",
                    start,
                )
            )
            return self._failure(
                execution_id,
                envelope,
                ExecutionStatus.PERMANENT_FAILURE,
                steps,
                "Content-Type must be application/json.",
            )
        steps.append(
            _step("validate_content_type", StepStatus.SUCCESS, "Content-Type accepted.", start)
        )

        start = time.perf_counter()
        if raw_body_size > self._settings.max_payload_bytes:
            steps.append(
                _step(
                    "validate_payload_size",
                    StepStatus.FAILED,
                    f"Payload exceeds {self._settings.max_payload_bytes} bytes.",
                    start,
                )
            )
            return self._failure(
                execution_id,
                envelope,
                ExecutionStatus.PERMANENT_FAILURE,
                steps,
                "Payload exceeds maximum allowed size.",
            )
        steps.append(
            _step("validate_payload_size", StepStatus.SUCCESS, "Payload size within limit.", start)
        )

        start = time.perf_counter()
        issues = validate_envelope(envelope, locale)
        if issues:
            detail = "; ".join(i["message"] for i in issues)
            steps.append(_step("validate_envelope", StepStatus.FAILED, detail, start))
            return self._failure(
                execution_id,
                envelope,
                ExecutionStatus.PERMANENT_FAILURE,
                steps,
                detail,
            )
        steps.append(_step("validate_envelope", StepStatus.SUCCESS, "Envelope validated.", start))

        start = time.perf_counter()
        if envelope.event_type not in SUPPORTED_EVENT_TYPES:
            steps.append(
                _step(
                    "route_event",
                    StepStatus.FAILED,
                    f"Unknown event type: {envelope.event_type}.",
                    start,
                )
            )
            return self._failure(
                execution_id,
                envelope,
                ExecutionStatus.PERMANENT_FAILURE,
                steps,
                f"Unknown event type: {envelope.event_type}.",
            )
        target = route_target(envelope.event_type)
        steps.append(
            _step("route_event", StepStatus.SUCCESS, f"Routed to {target}.", start)
        )

        return self._run_handler(
            execution_id,
            envelope,
            steps,
            target=target or "",
            is_replay=False,
        )

    def replay(self, execution_id: str) -> ProcessEventResponse:
        prior = self._executions.get(execution_id)
        if prior is None:
            raise KeyError("Execution not found.")

        if prior.status not in {
            ExecutionStatus.RETRYABLE_FAILURE,
            ExecutionStatus.PERMANENT_FAILURE,
        }:
            raise ValueError("Execution is not eligible for replay.")

        envelope = EventEnvelope(
            eventId=prior.event_id,
            eventType=prior.event_type,
            correlationId=prior.correlation_id,
            occurredAt="2026-07-10T08:00:00Z",
            payload=_payload_from_steps(prior),
        )

        new_execution_id = str(uuid.uuid4())
        steps: list[ProcessStep] = [
            _step("validate_replay", StepStatus.SUCCESS, "Replay request accepted.", time.perf_counter())
        ]

        if prior.status == ExecutionStatus.PERMANENT_FAILURE:
            steps.append(
                _step(
                    "process_handler",
                    StepStatus.FAILED,
                    prior.error or "Permanent failure cannot be replayed.",
                    time.perf_counter(),
                )
            )
            result = prior.model_copy(
                update={
                    "execution_id": new_execution_id,
                    "replayed": True,
                    "steps": steps + prior.steps[-1:],
                    "error": prior.error,
                }
            )
            self._executions.put(new_execution_id, result)
            return result

        target = prior.route_target or route_target(prior.event_type) or ""
        return self._run_handler(
            new_execution_id,
            envelope,
            steps,
            target=target,
            is_replay=True,
            prior_retryable=True,
            replayed=True,
        )

    def _run_handler(
        self,
        execution_id: str,
        envelope: EventEnvelope,
        steps: list[ProcessStep],
        *,
        target: str,
        is_replay: bool,
        prior_retryable: bool = False,
        replayed: bool = False,
    ) -> ProcessEventResponse:
        start = time.perf_counter()
        try:
            detail = process_routed_event(
                envelope.event_type,
                envelope.payload,
                is_replay=is_replay,
                prior_retryable=prior_retryable,
            )
        except HandlerError as exc:
            steps.append(
                _step(
                    "process_handler",
                    StepStatus.FAILED,
                    exc.args[0],
                    start,
                    attempt_count=2 if is_replay else 1,
                )
            )
            status = (
                ExecutionStatus.RETRYABLE_FAILURE
                if exc.retryable
                else ExecutionStatus.PERMANENT_FAILURE
            )
            return self._failure(
                execution_id,
                envelope,
                status,
                steps,
                exc.args[0],
                route_target=target,
                replayed=replayed,
            )

        steps.append(
            _step(
                "process_handler",
                StepStatus.SUCCESS,
                detail,
                start,
                attempt_count=2 if is_replay else 1,
            )
        )
        result = ProcessEventResponse(
            execution_id=execution_id,
            event_id=envelope.event_id,
            correlation_id=envelope.correlation_id,
            event_type=envelope.event_type,
            status=ExecutionStatus.SUCCESS,
            duplicate=False,
            replayed=replayed,
            route_target=target,
            steps=steps,
            error=None,
        )
        self._dedup.put(envelope.event_id, result)
        self._executions.put(execution_id, result)
        return result

    def _failure(
        self,
        execution_id: str,
        envelope: EventEnvelope,
        status: ExecutionStatus,
        steps: list[ProcessStep],
        error: str,
        *,
        route_target: str | None = None,
        replayed: bool = False,
    ) -> ProcessEventResponse:
        result = ProcessEventResponse(
            execution_id=execution_id,
            event_id=envelope.event_id,
            correlation_id=envelope.correlation_id,
            event_type=envelope.event_type,
            status=status,
            duplicate=False,
            replayed=replayed,
            route_target=route_target,
            steps=steps,
            error=error,
        )
        self._executions.put(execution_id, result)
        return result


def _step(
    name: str,
    status: StepStatus,
    detail: str,
    started_at: float,
    *,
    attempt_count: int = 1,
) -> ProcessStep:
    duration_ms = max(1, int((time.perf_counter() - started_at) * 1000))
    return ProcessStep(
        name=name,
        status=status,
        duration_ms=duration_ms,
        detail=detail,
        attempt_count=attempt_count,
    )


def _payload_from_steps(prior: ProcessEventResponse) -> dict[str, Any]:
    if prior.status == ExecutionStatus.RETRYABLE_FAILURE:
        payload: dict[str, Any] = {"notes": "retry-demo", "demoMode": "retry"}
        if prior.event_type == "crm.lead.created":
            payload["leadId"] = "lead-replay-demo"
        elif prior.event_type == "billing.subscription.updated":
            payload["subscriptionId"] = "sub-replay-demo"
        else:
            payload["ticketId"] = "ticket-replay-demo"
        return payload
    return {"status": "BLOCKED", "demoMode": "blocked"}
