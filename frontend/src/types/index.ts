export type Locale = "en" | "ja";

export type ExecutionStatus =
  | "success"
  | "retryable_failure"
  | "permanent_failure"
  | "duplicate";

export type StepStatus = "success" | "failed" | "skipped";

export type EventEnvelope = {
  eventId: string;
  eventType: string;
  correlationId: string;
  occurredAt: string;
  payload: Record<string, unknown>;
};

export type ProcessStep = {
  name: string;
  status: StepStatus;
  durationMs: number;
  detail: string;
  attemptCount: number;
};

export type ProcessEventResponse = {
  executionId: string;
  eventId: string;
  correlationId: string;
  eventType: string;
  status: ExecutionStatus;
  duplicate: boolean;
  replayed: boolean;
  routeTarget: string | null;
  steps: ProcessStep[];
  error: string | null;
};

export type SampleScenario = {
  id: string;
  labelEn: string;
  labelJa: string;
  descriptionEn: string;
  descriptionJa: string;
  envelope: EventEnvelope;
};

export type SampleScenariosResponse = {
  scenarios: SampleScenario[];
};
