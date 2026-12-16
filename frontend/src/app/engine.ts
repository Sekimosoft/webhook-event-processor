import { now, id, duration } from "./kit";
export const types = [
  "crm.lead.created",
  "billing.subscription.updated",
  "support.ticket.created",
];
export const targets = ["CRM", "Billing", "Support", "Paused"];
export type Routes = Record<string, string>;
export type Envelope = {
  eventId: string;
  eventType: string;
  payload: Record<string, unknown>;
};
export type EventRow = Envelope & {
  status: string;
  handler: string;
  reason: string;
  at: string;
  history: {
    action: string;
    at: string;
    result: string;
    handler: string;
    ms: number;
  }[];
};
export function dispatch(
  e: Envelope,
  routes: Routes,
  previous?: EventRow,
  action = "Process",
): EventRow {
  const start = performance.now(),
    at = now(),
    handler = routes[e.eventType],
    p = e.payload;
  let status = "Success",
    reason = "";
  if (handler === "Paused") {
    status = "Queued";
    reason = "Route paused";
  } else if (p.demoMode === "blocked" || p.status === "BLOCKED") {
    status = "Failed";
    reason = "Blocked payload";
  } else if (!previous && p.demoMode === "retry") {
    status = "Failed";
    reason = "Temporary handler outage";
  }
  const result =
    reason ||
    {
      CRM: "Lead indexed",
      Billing: "Subscription synced",
      Support: "Ticket queued",
    }[handler] +
      " · " +
      String(p.leadId ?? p.ticketId ?? p.subscriptionId ?? e.eventId);
  return {
    ...e,
    handler,
    at,
    status,
    reason,
    history: [
      ...(previous?.history ?? []),
      { action, at, handler, result, ms: duration(start) },
    ],
  };
}
export function ingest(raw: string, routes: Routes, events: EventRow[]) {
  const x = parseJson(raw),
    batch: unknown[] = Array.isArray(x) ? x : [x];
  if (!batch.length) throw Error("Provide at least one event");
  const seen = new Set(events.map((e) => e.eventId)),
    duplicates: string[] = [],
    added: EventRow[] = [];
  batch.forEach((item, i) => {
    const e = item as Envelope;
    if (
      !e ||
      typeof e.eventId !== "string" ||
      !e.eventId.trim() ||
      !types.includes(e.eventType) ||
      !e.payload ||
      typeof e.payload !== "object" ||
      Array.isArray(e.payload)
    )
      throw Error(
        "Invalid event " +
          (i + 1) +
          ". Provide eventId, a supported eventType and a payload object. Nothing imported.",
      );
    const eventId = e.eventId.trim();
    if (seen.has(eventId)) {
      duplicates.push(eventId);
      return;
    }
    seen.add(eventId);
    added.push(
      dispatch({ eventId, eventType: e.eventType, payload: e.payload }, routes),
    );
  });
  return { events: [...added, ...events], duplicates, added: added.length };
}
export function examples() {
  return types.map((eventType, i) => ({
    eventId: "evt-" + id().slice(0, 10),
    eventType,
    payload: [
      { leadId: "Northwind-12" },
      { subscriptionId: "sub-7", demoMode: "retry" },
      { ticketId: "T-28" },
    ][i],
  }));
}
export function seed() {
  const routes = Object.fromEntries(
    types.map((t, i) => [t, targets[i]]),
  ) as Routes;
  return {
    routes,
    events: ingest(JSON.stringify(examples()), routes, []).events,
  };
}

function parseJson(value:string){
  try {return JSON.parse(value)} catch {throw Error("Invalid JSON")}
}
