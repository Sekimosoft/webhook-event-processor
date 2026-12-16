"use client";
import {useCopy} from "@/lib/workspace-ja";
import { useState } from "react";
import { Exports, Field, Metrics, pretty, pct, useStore } from "./kit";
import {
  dispatch,
  ingest,
  types,
  targets,
  seed,
  examples,
  type EventRow,
} from "./engine";
export default function Workspace() {
  const tr=useCopy();
  const { state, save, fail, panel } = useStore("events.v2", seed);
  const [raw, set] = useState(
      pretty({
        eventId: "evt-101",
        eventType: types[0],
        payload: { leadId: "Oak-7" },
      }),
    ),
    [search, query] = useState(""),
    [category, choose] = useState("All"),
    [status, filter] = useState("All");
  if (!state) return panel;
  const { routes, events } = state;
  const rows = events.filter(
    (e) =>
      (category === "All" ||
        e.eventType.startsWith(category.toLowerCase() + ".")) &&
      (status === "All" || status === e.status) &&
      pretty(e).toLowerCase().includes(search.toLowerCase()),
  );
  const attempts = rows.flatMap((e) => e.history),
    count = (s: string) => rows.filter((e) => e.status === s).length;
  function process() {
    try {
      const result = ingest(raw, routes, events);
      if (
        save(
          { routes, events: result.events },
          result.added +
            " imported · " +
            result.duplicates.length +
            " duplicates skipped " +
            result.duplicates.join(", "),
        )
      ) {
        filter("All");
        choose("All");
        query("");
      }
    } catch (e) {
      fail((e as Error).message);
    }
  }
  function repeat(e: EventRow, action: string) {
    const updated = dispatch(e, routes, e, action);
    save(
      { routes, events: [updated, ...events.filter((x) => x !== e)] },
      action +
        " · " +
        e.eventId +
        " · " +
        updated.status +
        " " +
        updated.reason,
    );
    filter("All");
  }
  return (
    <>
      {panel}
      <Metrics
        items={{
          "Events in view": rows.length,
          "Success rate": pct(count("Success"), rows.length),
          Failed: count("Failed"),
          Queued: count("Queued"),
          "Avg. per attempt": attempts.length
            ? (
                attempts.reduce((s, a) => s + a.ms, 0) / attempts.length
              ).toFixed(3) + " ms"
            : "—",
        }}
      />
      <div className="grid">
        <section>
          <h2>{tr("Event intake")}</h2>
          <label>
            {tr("JSON event or array")} <textarea
              rows={8}
              value={raw}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <div className="bar">
            <button onClick={process}>{tr("Process events")}</button>
            <button className="light" onClick={() => set(pretty(examples()))}>
              {tr("Load sample batch")} </button>
          </div>
          <p className="hint">
            {tr("Paste a JSON array for bulk intake. Duplicate IDs are skipped. Set payload.demoMode to “retry” for a temporary failure or “blocked” for a permanent rejection.")} </p>
        </section>
        <section>
          <h2>{tr("Routing rules")}</h2>
          <p className="hint">
            {tr("Changes apply to new events, retries and explicit replays. Resume a paused route and process queued events individually.")} </p>
          {types.map((t) => (
            <div key={t} className="row">
              <Field
                label={t}
                value={routes[t]}
                options={targets}
                set={(v) =>
                  save({ events, routes: { ...routes, [t]: v } }, "Route saved")
                }
              />
            </div>
          ))}
        </section>
      </div>
      <section>
        <div className="pair">
          <h2>{tr("Event stream")}</h2>
          <button
            className="light"
            onClick={() => {
              filter("Failed");
              choose("All");
              query("");
            }}
          >
            {tr("Failed events (")}{events.filter((e) => e.status === "Failed").length}{tr("Failed events (").endsWith("（")?"）":")"}
          </button>
        </div>
        <div className="fields">
          <Field label="Search events" value={search} set={query} />
          <Field
            label="Source"
            options={["All", "CRM", "Billing", "Support"]}
            value={category}
            set={choose}
          />
          <Field
            label="Status"
            value={status}
            options={["All", "Success", "Failed", "Queued"]}
            set={filter}
          />
        </div>
        <Exports rows={rows} name="events" />
        {rows.map((e) => (
          <div className="row" key={e.eventId}>
            <div className="pair">
              <b>
                {e.eventType} → {tr(e.handler)}
              </b>
              <b className={e.status === "Success" ? "ok" : "bad"}>
                {tr(e.status)} {e.reason && tr(e.reason)}
              </b>
            </div>
            <div className="pair">
              <span>
                {e.eventId} · {e.at}
              </span>
              <div className="bar">
                {e.status !== "Success" && (
                  <button
                    disabled={
                      routes[e.eventType] === "Paused" ||
                      e.reason === "Blocked payload"
                    }
                    onClick={() =>
                      repeat(e, e.status === "Queued" ? "Resume" : "Retry")
                    }
                  >
                    {tr(e.status === "Queued" ? "Resume" : "Retry")}
                  </button>
                )}
                <button className="light" onClick={() => repeat(e, "Replay")}>
                  {tr("Replay")} </button>
              </div>
            </div>
            <details>
              <summary>{tr("Timeline ·")} {e.history.length} {tr("attempts")}</summary>
              <pre>{pretty(e.payload)}</pre>
              <ol>
                {e.history.map((h, i) => (
                  <li key={i}>
                    {h.at} · {tr(h.action)} → {tr(h.handler)} · {tr(h.result)} ·{" "}
                    {h.ms.toFixed(3)} {tr("ms")} </li>
                ))}
              </ol>
            </details>
          </div>
        ))}
      </section>
    </>
  );
}
