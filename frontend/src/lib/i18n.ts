import type { Locale } from "@/types";

export type { Locale };
export const DEFAULT_LOCALE: Locale = "en";

export type Messages = {
  brand: string;
  title: string;
  description: string;
  sectionScenario: string;
  sectionInput: string;
  sectionResult: string;
  chooseScenario: string;
  eventJson: string;
  processEvent: string;
  processing: string;
  replayEvent: string;
  replaying: string;
  executionResult: string;
  executionId: string;
  eventId: string;
  correlationId: string;
  routeTarget: string;
  status: string;
  duplicate: string;
  replayed: string;
  stepTimeline: string;
  auditLog: string;
  errUnexpected: string;
  errApiConnection: string;
  errNotFound: string;
  errInvalidJson: string;
  statusSuccess: string;
  statusDuplicate: string;
  statusRetryable: string;
  statusPermanent: string;
  footer: string;
  langSwitchLabel: string;
  langEn: string;
  langJa: string;
};

const en: Messages = {
  brand: "Sekimosoft · Portfolio Demo",
  title: "Webhook Event Processor",
  description:
    "Receive events, prevent duplicates, route to the right handler, and replay failed events safely — mock sources only.",
  sectionScenario: "1. Scenario",
  sectionInput: "2. Event input",
  sectionResult: "3. Execution result",
  chooseScenario: "Choose a demo scenario",
  eventJson: "Event envelope (JSON)",
  processEvent: "Process event",
  processing: "Processing event…",
  replayEvent: "Replay event",
  replaying: "Replaying event…",
  executionResult: "Event execution",
  executionId: "Execution ID",
  eventId: "Event ID",
  correlationId: "Correlation ID",
  routeTarget: "Route target",
  status: "Status",
  duplicate: "Duplicate event (cached result)",
  replayed: "Replayed execution",
  stepTimeline: "Step timeline",
  auditLog: "Audit log (JSON)",
  errUnexpected: "Event request failed. Please try again.",
  errApiConnection:
    "Unable to connect to the demo API. Please try again after the service starts.",
  errNotFound:
    "The requested resource could not be found. Try processing a new event.",
  errInvalidJson: "Event JSON is invalid. Check the envelope format.",
  statusSuccess: "Success",
  statusDuplicate: "Duplicate",
  statusRetryable: "Retryable failure",
  statusPermanent: "Permanent failure",
  footer:
    "Fictional demo events only. Mock handlers — no external API keys. EN / JP toggle in header.",
  langSwitchLabel: "Language",
  langEn: "EN",
  langJa: "JP",
};

const ja: Messages = {
  brand: "Sekimosoft · ポートフォリオデモ",
  title: "Webhookイベントプロセッサ",
  description:
    "イベントを受信し、重複を防ぎ、適切なハンドラへ振り分け、失敗イベントを安全に再実行します — モックソースのみ。",
  sectionScenario: "1. シナリオ",
  sectionInput: "2. イベント入力",
  sectionResult: "3. 実行結果",
  chooseScenario: "デモシナリオを選択",
  eventJson: "イベントエンベロープ（JSON）",
  processEvent: "イベントを処理",
  processing: "イベント処理中…",
  replayEvent: "イベントをリプレイ",
  replaying: "イベントをリプレイ中…",
  executionResult: "イベント実行",
  executionId: "実行ID",
  eventId: "イベントID",
  correlationId: "相関ID",
  routeTarget: "ルート先",
  status: "ステータス",
  duplicate: "重複イベント（キャッシュ結果）",
  replayed: "リプレイ実行",
  stepTimeline: "ステップタイムライン",
  auditLog: "監査ログ（JSON）",
  errUnexpected: "イベントリクエストに失敗しました。もう一度お試しください。",
  errApiConnection:
    "デモAPIに接続できませんでした。サービス起動後に、もう一度お試しください。",
  errNotFound: "要求されたリソースが見つかりませんでした。新しいイベントを処理してください。",
  errInvalidJson: "イベントJSONが無効です。エンベロープ形式を確認してください。",
  statusSuccess: "成功",
  statusDuplicate: "重複",
  statusRetryable: "再試行可能な失敗",
  statusPermanent: "恒久的な失敗",
  footer: "架空のデモイベントのみ。モックハンドラ — 外部APIキー不要。",
  langSwitchLabel: "言語",
  langEn: "EN",
  langJa: "JP",
};

const MESSAGES: Record<Locale, Messages> = { en, ja };

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}

export function labelStatus(locale: Locale, status: string): string {
  const t = getMessages(locale);
  if (status === "success") return t.statusSuccess;
  if (status === "duplicate") return t.statusDuplicate;
  if (status === "retryable_failure") return t.statusRetryable;
  if (status === "permanent_failure") return t.statusPermanent;
  return status;
}

export function labelStep(locale: Locale, stepName: string): string {
  const map: Record<string, { en: string; ja: string }> = {
    validate_content_type: { en: "Validate content type", ja: "Content-Type検証" },
    validate_payload_size: { en: "Validate payload size", ja: "ペイロードサイズ検証" },
    validate_envelope: { en: "Validate envelope", ja: "エンベロープ検証" },
    route_event: { en: "Route event", ja: "イベント振り分け" },
    process_handler: { en: "Process handler", ja: "ハンドラ処理" },
    validate_replay: { en: "Validate replay", ja: "リプレイ検証" },
  };
  const entry = map[stepName];
  if (!entry) return stepName;
  return locale === "ja" ? entry.ja : entry.en;
}

export function translateStepDetail(locale: Locale, detail: string): string {
  if (locale === "en") return detail;
  const exact: Record<string, string> = {
    "Content-Type accepted.": "Content-Typeを受理しました。",
    "Content-Type must be application/json.": "Content-Typeはapplication/jsonである必要があります。",
    "Payload size within limit.": "ペイロードサイズは制限内です。",
    "Envelope validated.": "エンベロープを検証しました。",
    "Replay request accepted.": "リプレイ要求を受理しました。",
    "Downstream handler temporarily unavailable.": "下流ハンドラが一時的に利用できません。",
    "Event payload is blocked from processing.": "イベントペイロードは処理がブロックされています。",
  };
  if (exact[detail]) return exact[detail];
  if (detail.startsWith("Routed to "))
    return `振り分け先: ${detail.replace("Routed to ", "").replace(".", "")}。`;
  if (detail.startsWith("CRM lead indexed:"))
    return detail.replace("CRM lead indexed:", "CRMリードを索引しました:");
  if (detail.startsWith("Billing subscription synced:"))
    return detail.replace("Billing subscription synced:", "請求サブスクリプションを同期しました:");
  if (detail.startsWith("Support ticket queued:"))
    return detail.replace("Support ticket queued:", "サポートチケットをキューに追加しました:");
  return detail;
}

export function scenarioLabel(
  locale: Locale,
  scenario: { labelEn: string; labelJa: string }
): string {
  return locale === "ja" ? scenario.labelJa : scenario.labelEn;
}

export function scenarioDescription(
  locale: Locale,
  scenario: { descriptionEn: string; descriptionJa: string }
): string {
  return locale === "ja" ? scenario.descriptionJa : scenario.descriptionEn;
}
