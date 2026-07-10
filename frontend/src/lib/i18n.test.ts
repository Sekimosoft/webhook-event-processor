import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  getMessages,
  labelStatus,
  labelStep,
  translateStepDetail,
} from "@/lib/i18n";
import { formatApiError, joinApiPath, normalizeApiBaseUrl, ApiError } from "@/lib/api";

describe("i18n", () => {
  it("defaults to English", () => {
    expect(DEFAULT_LOCALE).toBe("en");
  });

  it("returns localized titles", () => {
    expect(getMessages("en").title).toBe("Webhook Event Processor");
    expect(getMessages("ja").processEvent).toBe("イベントを処理");
  });

  it("labels statuses and steps", () => {
    expect(labelStatus("ja", "retryable_failure")).toBe("再試行可能な失敗");
    expect(labelStep("en", "route_event")).toBe("Route event");
  });

  it("translates step details for JP UI", () => {
    expect(translateStepDetail("ja", "Envelope validated.")).toBe("エンベロープを検証しました。");
  });
});

describe("api helpers", () => {
  it("normalizes trailing slashes", () => {
    expect(normalizeApiBaseUrl("https://example.com/")).toBe("https://example.com");
    expect(joinApiPath("https://example.com/", "/api/v1/health")).toBe(
      "https://example.com/api/v1/health"
    );
  });

  it("maps network and not-found errors", () => {
    expect(formatApiError(new TypeError("Failed to fetch"), "en")).toContain("Unable to connect");
    expect(formatApiError(new ApiError("Not Found", 404), "ja")).toContain("見つかりません");
  });
});

describe("scenario visualization", () => {
  it("covers required demo statuses", () => {
    const statuses = ["success", "duplicate", "retryable_failure", "permanent_failure"];
    for (const status of statuses) {
      expect(labelStatus("en", status)).toBeTruthy();
      expect(labelStatus("ja", status)).toBeTruthy();
    }
  });
});
