"use client";

import {
  getMessages,
  labelStatus,
  labelStep,
  translateStepDetail,
} from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { buttonSecondary, colors, statusColor, wrapText } from "@/lib/theme";
import type { ProcessEventResponse } from "@/types";

type Props = {
  response: ProcessEventResponse;
  onReplay?: () => void;
  replayLoading?: boolean;
  actionDisabled?: boolean;
};

export function ExecutionResultPanel({
  response,
  onReplay,
  replayLoading,
  actionDisabled,
}: Props) {
  const { locale } = useLocale();
  const t = getMessages(locale);
  const canReplay = response.status === "retryable_failure";

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <h2 style={{ margin: 0, fontSize: "1.125rem" }}>{t.executionResult}</h2>
        <span
          style={{
            padding: "0.25rem 0.75rem",
            borderRadius: 999,
            fontWeight: 700,
            fontSize: "0.8125rem",
            color: statusColor(response.status),
            border: `1px solid ${statusColor(response.status)}55`,
            background: `${statusColor(response.status)}22`,
          }}
        >
          {labelStatus(locale, response.status)}
        </span>
      </div>

      <div style={{ display: "grid", gap: "0.35rem", fontSize: "0.875rem" }}>
        <Meta label={t.executionId} value={response.executionId} />
        <Meta label={t.eventId} value={response.eventId} />
        <Meta label={t.correlationId} value={response.correlationId} />
        {response.routeTarget && <Meta label={t.routeTarget} value={response.routeTarget} />}
      </div>

      {response.duplicate && (
        <p style={{ margin: 0, color: colors.warning, fontSize: "0.875rem" }}>{t.duplicate}</p>
      )}
      {response.replayed && (
        <p style={{ margin: 0, color: colors.success, fontSize: "0.875rem" }}>{t.replayed}</p>
      )}
      {response.error && (
        <p style={{ margin: 0, color: colors.danger, fontSize: "0.875rem", ...wrapText }}>
          {translateStepDetail(locale, response.error)}
        </p>
      )}

      <div>
        <h3 style={{ margin: "0 0 0.75rem", fontSize: "1rem" }}>{t.stepTimeline}</h3>
        <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: "0.625rem" }}>
          {response.steps.map((step, index) => (
            <li
              key={`${step.name}-${index}`}
              style={{
                padding: "0.75rem",
                borderRadius: 8,
                background: colors.surfaceAlt,
                border: `1px solid ${colors.border}`,
              }}
            >
              <p style={{ margin: "0 0 0.25rem", fontWeight: 600, fontSize: "0.875rem" }}>
                {labelStep(locale, step.name)}
              </p>
              <p style={{ margin: 0, color: colors.muted, fontSize: "0.8125rem", ...wrapText }}>
                {translateStepDetail(locale, step.detail)}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {canReplay && onReplay && (
        <button
          type="button"
          onClick={onReplay}
          disabled={actionDisabled || replayLoading}
          style={{ ...buttonSecondary, opacity: actionDisabled || replayLoading ? 0.6 : 1 }}
        >
          {replayLoading ? t.replaying : t.replayEvent}
        </button>
      )}

      <pre
        style={{
          margin: 0,
          padding: "1rem",
          borderRadius: 8,
          background: "#0d1117",
          border: `1px solid ${colors.border}`,
          overflow: "auto",
          maxHeight: 280,
          fontSize: "0.8125rem",
          ...wrapText,
        }}
      >
        {JSON.stringify(response, null, 2)}
      </pre>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <p style={{ margin: 0, ...wrapText }}>
      <span style={{ color: colors.muted }}>{label}: </span>
      <span>{value}</span>
    </p>
  );
}
