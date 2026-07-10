"use client";

import { scenarioDescription, scenarioLabel } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { colors } from "@/lib/theme";
import type { SampleScenario } from "@/types";

type Props = {
  scenarios: SampleScenario[];
  selectedId: string | null;
  onSelect: (scenario: SampleScenario) => void;
  disabled?: boolean;
};

export function ScenarioSelector({ scenarios, selectedId, onSelect, disabled }: Props) {
  const { locale } = useLocale();

  return (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      {scenarios.map((scenario) => {
        const selected = selectedId === scenario.id;
        return (
          <button
            key={scenario.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(scenario)}
            style={{
              textAlign: "left",
              width: "100%",
              background: selected ? colors.surfaceAlt : colors.surface,
              border: `1px solid ${selected ? colors.accent : colors.border}`,
              borderRadius: 10,
              color: colors.text,
              padding: "0.875rem 1rem",
              cursor: disabled ? "not-allowed" : "pointer",
              opacity: disabled ? 0.6 : 1,
            }}
          >
            <p style={{ margin: 0, fontWeight: 600 }}>{scenarioLabel(locale, scenario)}</p>
            <p style={{ margin: "0.35rem 0 0", color: colors.muted, fontSize: "0.875rem" }}>
              {scenarioDescription(locale, scenario)}
            </p>
          </button>
        );
      })}
    </div>
  );
}
