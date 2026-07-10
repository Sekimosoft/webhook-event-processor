import type {
  EventEnvelope,
  ProcessEventResponse,
  SampleScenariosResponse,
} from "@/types";
import type { Locale, Messages } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n";

const RAW_API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const API_BASE = normalizeApiBaseUrl(RAW_API_BASE);

export function normalizeApiBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

export function joinApiPath(base: string, path: string): string {
  return `${normalizeApiBaseUrl(base)}${path}`;
}

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

function isNetworkFailure(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err instanceof TypeError ||
    /failed to fetch|networkerror|load failed/i.test(err.message)
  );
}

function isNotFoundError(message: string, status?: number): boolean {
  return status === 404 || /^not found$/i.test(message.trim());
}

export function formatApiError(err: unknown, locale: Locale, t?: Messages): string {
  const messages = t ?? getMessages(locale);
  if (err instanceof ApiError) {
    if (isNotFoundError(err.message, err.status)) return messages.errNotFound;
    return err.message || messages.errUnexpected;
  }
  if (isNetworkFailure(err)) return messages.errApiConnection;
  if (err instanceof Error) return err.message || messages.errUnexpected;
  return messages.errUnexpected;
}

async function parseError(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data.detail === "string") return data.detail;
  } catch {
    /* ignore */
  }
  return fallback;
}

export async function fetchSampleScenarios(): Promise<SampleScenariosResponse> {
  const response = await fetch(joinApiPath(API_BASE, "/api/v1/sample-scenarios"), {
    cache: "no-store",
  });
  if (!response.ok) throw new ApiError(await parseError(response, "Failed to load scenarios."));
  return response.json();
}

export async function processEvent(
  envelope: EventEnvelope,
  locale: Locale = "en"
): Promise<ProcessEventResponse> {
  const t = getMessages(locale);
  try {
    const response = await fetch(joinApiPath(API_BASE, `/api/v1/events/process?locale=${locale}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(envelope),
    });
    if (!response.ok) {
      throw new ApiError(await parseError(response, t.errUnexpected), response.status);
    }
    return response.json();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(formatApiError(err, locale, t));
  }
}

export async function replayEvent(
  executionId: string,
  locale: Locale = "en"
): Promise<ProcessEventResponse> {
  const t = getMessages(locale);
  try {
    const response = await fetch(
      joinApiPath(API_BASE, `/api/v1/events/${encodeURIComponent(executionId)}/replay`),
      { method: "POST" }
    );
    if (!response.ok) {
      throw new ApiError(await parseError(response, t.errUnexpected), response.status);
    }
    return response.json();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(formatApiError(err, locale, t));
  }
}

export function getApiBaseUrl(): string {
  return API_BASE;
}
