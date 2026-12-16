import { it, expect } from "vitest";
import { dispatch, ingest, seed, examples } from "./engine";
it("deduplicates within and across batches and validates the entire batch", () => {
  const { routes } = seed(),
    [e] = examples();
  const a = ingest(JSON.stringify([e, e]), routes, []);
  expect(a.added).toBe(1);
  expect(ingest(JSON.stringify(e), routes, a.events).added).toBe(0);
  expect(() => ingest(JSON.stringify([e, {}]), routes, [])).toThrow();
});
it("routes, queues and replays while retaining history", () => {
  const { events, routes } = seed(),
    e = events[1];
  expect(e.status).toBe("Failed");
  const retry = dispatch(e, routes, e, "Retry");
  expect(retry.status).toBe("Success");
  expect(retry.history).toHaveLength(2);
  expect(dispatch(e, { ...routes, [e.eventType]: "Paused" }).status).toBe(
    "Queued",
  );
  expect(dispatch(e, { ...routes, [e.eventType]: "CRM" }, retry).handler).toBe(
    "CRM",
  );
});
