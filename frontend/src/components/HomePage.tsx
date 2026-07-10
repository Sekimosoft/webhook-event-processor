"use client";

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

  useEffect(() => {
    fetchSampleScenarios()
      .then((data) => {
        setScenarios(data.scenarios);
        const initial = data.scenarios.find((s) => s.id === "success") ?? data.scenarios[0];
        if (initial) {
          setSelectedId(initial.id);
          setEventJson(JSON.stringify(initial.envelope, null, 2));
        }
      })
      .catch(() => setError(t.errApiConnection));
  }, [locale, t.errApiConnection]);

  function selectScenario(scenario: SampleScenario) {
    setSelectedId(scenario.id);
    setEventJson(JSON.stringify(scenario.envelope, null, 2));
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

        <div style={{ display: "grid", gap: "1.5rem" }}>
          <section style={layout.card}>
            <h2 style={{ margin: "0 0 1rem", fontSize: "1.125rem" }}>{t.sectionScenario}</h2>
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
                onChange={(e) => setEventJson(e.target.value)}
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
            {error}
          </p>
        )}

        <footer style={{ marginTop: "2.5rem", color: colors.muted, fontSize: "0.875rem" }}>
          {t.footer}
        </footer>
      </div>
    </main>
  );
}
