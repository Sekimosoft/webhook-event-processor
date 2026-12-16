# Webhook Event Processor

## V2 · Webhook Event Processor

Load a batch, process it twice to test duplicate detection, then retry a failed event. Routes and timelines are local. API walkthrough data can reset on server restart. Use fictional records only. This workspace runs in the browser and persists in localStorage across normal restarts. Tabs must reload after a conflicting edit. Clearing site data removes local records. No account, cross-device sync or shared storage. Export before restoring samples. All rates and timings are calculated from local operations. The separate API walkthrough retains the existing backend and Japanese interface.

### English walkthrough

[Open the sample](https://webhook-event-processor-web.onrender.com/) · Mock events and handlers · No external delivery.

1. Process Success, then Duplicate.
2. Choose Retryable failure and process it.
3. Replay the event and inspect the outcome.

Use fictional data only. On a cold start, wait for the service to wake up and retry once. No sign-up required.

**Receive events safely — validate, deduplicate, route, and replay without losing auditability.**

A portfolio demo by [Sekimosoft](https://sekimosoft.com) from the BizDXAI platform.

**Status:** v1.0.0 — Mock event sources only, no API keys  
**Repository:** https://github.com/Sekimosoft/webhook-event-processor  
**Languages:** EN / JP toggle (default EN)

Copyright © Sekimosoft. No license is granted for reuse.

---

## 1. What it protects

Integrations fail when duplicate events double-charge workflows, malformed payloads crash handlers, or failed events disappear without a replay path.

This demo proves a **provider-agnostic ingestion layer**: envelope validation, deduplication, type-based routing, explicit failure states, and replay — distinct from payment-specific webhook handling in Project 04.

---

## 2. Business problem

Teams receive events from CRM, billing, and support systems. Without guardrails, the same event ID can run twice, oversized payloads can take down workers, and retryable failures get treated like permanent ones.

Operators need **validation before processing**, **idempotent dedup**, **clear routing**, and **safe replay** — not another message broker product.

---

## 3. Live demo

**URL:** https://webhook-event-processor-web.onrender.com/

**10-second pitch:** Events arrive → validated → deduplicated → routed to a mock handler → timeline returned. Failed retryable events can be replayed from the UI.

Mock sources only — no external API keys.

---

## 4. Screenshots

_(Add after Live Demo deploy via `node scripts/capture-screenshots.mjs`)_

---

## 5. Event workflow

```text
Receive → Validate envelope & content type → Deduplicate by event ID
  → Route by event type → Process mock handler → Return execution timeline
  → Replay failed retryable executions on demand
```

**Supported mock event types:**

| Event type | Route target |
|---|---|
| `crm.lead.created` | CRM lead handler |
| `billing.subscription.updated` | Billing subscription handler |
| `support.ticket.created` | Support ticket handler |

---

## 6. Supported scenarios

| Scenario | How to demo | Expected outcome |
|---|---|---|
| Success | Default CRM lead scenario | `success`, full timeline |
| Duplicate | Process same `eventId` twice after success | Second run: `duplicate: true` |
| Retryable failure | Support ticket + `retry-demo` in notes | `retryable_failure`, Replay button |
| Permanent failure | CRM lead + `demoMode: blocked` | `permanent_failure` |
| Replay success | Replay after retryable failure | `success`, `replayed: true` |

---

## 7. Architecture

```text
frontend/          Next.js UI (scenario picker, JSON input, timeline)
backend/
  app/services/    EventProcessor, dedup store, execution store
  app/validation/  Envelope rules
  app/api/         /events/process, /events/{id}/replay
```

In-memory stores in V1 — state resets on restart. No Kafka, Redis, or external bus.

---

## 8. Reliability decisions

| Decision | Rationale |
|---|---|
| Dedup on successful `eventId` only | Failed events remain replay-eligible |
| Explicit retryable vs permanent status | UI can offer replay only when safe |
| Content-type + payload size gates | Reject bad requests before routing |
| Mock handlers per event type | Proves routing without external deps |
| EN / JP static dictionaries | Portfolio bilingual standard |

---

## 9. Security and privacy

- Fictional demo payloads only — no PII
- No secrets required for public mock demo
- Sanitized API errors — no stack traces to clients
- Payload size limit (32 KB default)
- No arbitrary destination URLs or code execution

---

## 10. API

### `GET /api/v1/health`

Returns `{ "status": "ok", "mode": "mock" }`.

### `GET /api/v1/sample-scenarios`

Returns demo scenario envelopes for the UI.

### `POST /api/v1/events/process`

Process an event envelope. Requires `Content-Type: application/json`.

### `POST /api/v1/events/{executionId}/replay`

Replay a retryable failed execution.

---

## 11. Run locally

```bash
cp .env.example .env
# Terminal 1
cd backend && pip install -r requirements.txt && uvicorn app.main:app --port 8000
# Terminal 2
cd frontend && npm install && npm run dev
```

Open http://localhost:3000

---

## 12. Tests

```bash
cd backend && pytest -v
cd frontend && npm test && npm run lint && npm run build
```

CI: GitHub Actions on push to `main`.

---

## Deploy (Render)

1. **New → Blueprint** → connect this repository
2. Confirm **actual issued URLs** in Render dashboard
3. Set backend `CORS_ORIGINS` to frontend URL
4. Set frontend `NEXT_PUBLIC_API_URL` to backend URL → **redeploy frontend**
5. Smoke: success scenario → timeline → retryable + replay

---

## License

Copyright © Sekimosoft. No license is granted for reuse.
