from typing import Any

from app.models.schemas import SUPPORTED_EVENT_TYPES


class HandlerError(Exception):
    def __init__(self, message: str, *, retryable: bool = False):
        super().__init__(message)
        self.retryable = retryable


ROUTE_TARGETS: dict[str, str] = {
    "crm.lead.created": "crm-lead-handler",
    "billing.subscription.updated": "billing-subscription-handler",
    "support.ticket.created": "support-ticket-handler",
}


def route_target(event_type: str) -> str | None:
    return ROUTE_TARGETS.get(event_type)


def is_supported_event_type(event_type: str) -> bool:
    return event_type in SUPPORTED_EVENT_TYPES


def process_routed_event(
    event_type: str,
    payload: dict[str, Any],
    *,
    is_replay: bool = False,
    prior_retryable: bool = False,
) -> str:
    if payload.get("demoMode") == "blocked" or payload.get("status") == "BLOCKED":
        raise HandlerError("Event payload is blocked from processing.", retryable=False)

    notes = str(payload.get("notes", ""))
    demo_mode = str(payload.get("demoMode", ""))
    wants_retry_demo = "retry-demo" in notes or demo_mode == "retry"

    if wants_retry_demo and not is_replay and not prior_retryable:
        raise HandlerError("Downstream handler temporarily unavailable.", retryable=True)

    if event_type == "crm.lead.created":
        lead_id = payload.get("leadId", "lead-demo")
        return f"CRM lead indexed: {lead_id}."
    if event_type == "billing.subscription.updated":
        sub_id = payload.get("subscriptionId", "sub-demo")
        return f"Billing subscription synced: {sub_id}."
    if event_type == "support.ticket.created":
        ticket_id = payload.get("ticketId", "ticket-demo")
        return f"Support ticket queued: {ticket_id}."
    raise HandlerError(f"Unsupported event type: {event_type}", retryable=False)
