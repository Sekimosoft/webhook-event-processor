"use client";

import { PilotInvite } from "@/components/PilotInvite";
import {useCopy} from "@/lib/workspace-ja";
import { useEffect, useState } from "react";
import { ExecutionResultPanel } from "@/components/ExecutionResultPanel";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ScenarioSelector } from "@/components/ScenarioSelector";
import {
  fetchSampleScenarios,
  formatApiError,
  processEvent,
  replayEvent,
} from "@/lib/api";
import { getMessages } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { buttonPrimary, colors, inputStyle, labelStyle, layout } from "@/lib/theme";
import type { EventEnvelope, ProcessEventResponse, SampleScenario } from "@/types";

export function HomePage() {
  const tr=useCopy();
  const { locale } = useLocale();
  const t = getMessages(locale);

  const [scenarios, setScenarios] = useState<SampleScenario[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>("success");
  const [eventJson, setEventJson] = useState("");
  const [response, setResponse] = useState<ProcessEventResponse | null>(null);
  const [error, setError] = useState("");
  const [loadingProcess, setLoadingProcess] = useState(false);
  const [loadingReplay, setLoadingReplay] = useState(false);

  const loadingAny = loadingProcess || loadingReplay;

  const [attempt, setAttempt] = useState(0);
  const [lastSuccess, setLastSuccess] = useState<EventEnvelope | null>(null);

  useEffect(() => {
    let cancelled = false;
    setScenarios([]);
    setError("");
    setResponse(null);
    setLastSuccess(null);
    setEventJson("");
    fetchSampleScenarios()
      .then((data) => {
        if (cancelled) return;
        const initial = data.scenarios.find((s) => s.id === "success") ?? data.scenarios[0];
        if (!initial) throw new Error("Missing scenarios");
        setScenarios(data.scenarios);
        setSelectedId(initial.id);
        setEventJson(JSON.stringify({ ...initial.envelope, eventId: crypto.randomUUID() }, null, 2));
      })
      .catch(() => { if (!cancelled) setError(t.errApiConnection); });
    return () => { cancelled = true; };
  }, [locale, t.errApiConnection, attempt]);

  function selectScenario(scenario: SampleScenario) {
    const duplicate = scenario.id === "duplicate";
    if (duplicate && !lastSuccess) {
      setError(locale === "en" ? "Process a successful event before testing a duplicate." : t.errInvalidJson);
      return;
    }
    const envelope = duplicate ? lastSuccess : { ...scenario.envelope, eventId: crypto.randomUUID() };
    setSelectedId(scenario.id);
    setEventJson(JSON.stringify(envelope, null, 2));
    setResponse(null);
    setError("");
  }

  function parseEnvelope(): EventEnvelope | null {
    try {
      return JSON.parse(eventJson) as EventEnvelope;
    } catch {
      setError(t.errInvalidJson);
      return null;
    }
  }

  async function handleProcess() {
    const envelope = parseEnvelope();
    if (!envelope) return;
    setLoadingProcess(true);
    setError("");
    try {
      const result = await processEvent(envelope, locale);
      if (result.status === "success") setLastSuccess(envelope);
      setResponse(result);
    } catch (err) {
      setError(formatApiError(err, locale, t));
    } finally {
      setLoadingProcess(false);
    }
  }

  async function handleReplay() {
    if (!response) return;
    setLoadingReplay(true);
    setError("");
    try {
      const result = await replayEvent(response.executionId, locale);
      setResponse(result);
    } catch (err) {
      setError(formatApiError(err, locale, t));
    } finally {
      setLoadingReplay(false);
    }
  }

  return (
    <main style={layout.page}>
      <div style={layout.container}>
        <header style={{ marginBottom: "2rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "1rem",
              flexWrap: "wrap",
              marginBottom: "0.5rem",
            }}
          >
            <p style={{ color: colors.accent, fontWeight: 600, margin: 0, fontSize: "0.875rem" }}>
              {t.brand}
            </p>
            <LanguageToggle />
          </div>
          <h1 style={{ margin: "0 0 0.75rem", fontSize: "clamp(1.75rem, 4vw, 2.25rem)" }}>
            {t.title}
          </h1>
          <p style={{ color: colors.muted, margin: 0, maxWidth: 720, lineHeight: 1.6 }}>
            {t.description}
          </p>
        </header>
        {(
          <aside className="demoGuide" aria-label={tr("Sample instructions")}>
            <strong>{tr("Mock events and handlers · No external delivery.")}</strong>
            <p>{tr("Try it in 3 steps · No sign-up required")}</p>
            <ol><li>{tr("Process Success, then Duplicate.")}</li><li>{tr("Choose Retryable failure and process it.")}</li><li>{tr("Replay the event and inspect the outcome.")}</li></ol>
            <div role="status">{loadingAny || (!scenarios.length && !error) ? "Working… The sample service may take a minute to start." : error ? "If the service is starting, wait a moment and retry." : "Use fictional data only."}</div>
          </aside>
        )}

        <div style={{ display: "grid", gap: "1.5rem" }}>
          <section style={layout.card}>
            <h2 style={{ margin: "0 0 1rem", fontSize: "1.125rem" }}>{t.sectionScenario}</h2>
            {scenarios.length === 0 && (error
              ? <button type="button" style={buttonPrimary} onClick={() => setAttempt(n => n + 1)}>{tr("Retry")}</button>
              : <p role="status">{tr("Loading sample events…")}</p>)}
            <ScenarioSelector
              scenarios={scenarios}
              selectedId={selectedId}
              onSelect={selectScenario}
              disabled={loadingAny}
            />
          </section>

          <section style={layout.card}>
            <h2 style={{ margin: "0 0 1rem", fontSize: "1.125rem" }}>{t.sectionInput}</h2>
            <label style={{ display: "block" }}>
              <span style={labelStyle}>{t.eventJson}</span>
              <textarea
                value={eventJson}
                onChange={(e) => { setEventJson(e.target.value); setResponse(null); }}
                style={{ ...inputStyle, minHeight: 220, fontFamily: "monospace", resize: "vertical" }}
                spellCheck={false}
              />
            </label>
            <button
              type="button"
              onClick={() => void handleProcess()}
              disabled={loadingAny || !eventJson.trim()}
              style={{ ...buttonPrimary, marginTop: "1rem", opacity: loadingAny ? 0.6 : 1 }}
            >
              {loadingProcess ? t.processing : t.processEvent}
            </button>
          </section>

          {response && (
            <section style={layout.card}>
              <h2 style={{ margin: "0 0 1rem", fontSize: "1.125rem" }}>{t.sectionResult}</h2>
              <ExecutionResultPanel
                response={response}
                onReplay={() => void handleReplay()}
                replayLoading={loadingReplay}
                actionDisabled={loadingAny}
              />
            </section>
          )}
        </div>

        {loadingAny && !response && (
          <p style={{ marginTop: "1rem", color: colors.muted }}>
            {loadingProcess ? t.processing : t.replaying}
          </p>
        )}
        {error && (
          <p style={{ marginTop: "1rem", color: colors.danger }} role="alert">
            {tr(error)}
          </p>
        )}

        {(
          <nav className="demoLinks" aria-label={tr("Project resources")}>
            <span>{tr("Technology Stack · Next.js, TypeScript, Python, FastAPI")}</span>
            <a href="https://github.com/Sekimosoft/webhook-event-processor">GitHub</a>
            <a href={locale==="ja"?"https://sekimosoft.com/ja":"https://sekimosoft.com/"}>{tr("Back to Sekimosoft")}</a>
            <a href={locale==="ja"?"https://sekimosoft.com/ja/contact/project":"https://sekimosoft.com/contact/project"}>{tr("Discuss Your Project")}</a>
          </nav>
        )}
        <PilotInvite />
        <footer style={{ marginTop: "2.5rem", color: colors.muted, fontSize: "0.875rem" }}>
          {t.footer}
        </footer>
      </div>
    </main>
  );
}
