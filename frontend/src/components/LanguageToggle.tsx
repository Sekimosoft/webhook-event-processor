"use client";

import { useLocale } from "@/lib/locale-context";
import { getMessages } from "@/lib/i18n";
import { buttonSecondary, colors } from "@/lib/theme";

export function LanguageToggle() {
  const { locale, setLocale } = useLocale();
  const t = getMessages(locale);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
      <span style={{ fontSize: "0.875rem", color: colors.muted }}>{t.langSwitchLabel}</span>
      <div
        style={{
          display: "inline-flex",
          border: `1px solid ${colors.border}`,
          borderRadius: 8,
          overflow: "hidden",
        }}
      >
        {(["en", "ja"] as const).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            style={{
              ...buttonSecondary,
              border: "none",
              borderRadius: 0,
              background: locale === code ? colors.accent : "transparent",
              color: locale === code ? "#fff" : colors.text,
              padding: "0.4rem 0.7rem",
            }}
          >
            {code === "en" ? t.langEn : t.langJa}
          </button>
        ))}
      </div>
    </div>
  );
}
