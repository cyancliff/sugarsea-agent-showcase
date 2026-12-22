export type EffectResult = "applied" | "not_applied" | "unknown";

export type TaskState = "pending" | "blocked" | "completed" | "retryable";

export type Settlement = Readonly<{
  state: TaskState;
  attempt: number;
  receipt?: string;
}>;

/** Unknown side effects are blocked until a receipt or operator decision resolves them. */
export function settleEffect(input: Readonly<{
  previous: Settlement;
  result: EffectResult;
  receipt?: string;
  maxAttempts: number;
}>): Settlement {
  if (input.result === "applied") {
    return { state: "completed", attempt: input.previous.attempt, ...(input.receipt ? { receipt: input.receipt } : {}) };
  }
  if (input.result === "unknown") {
    return { state: "blocked", attempt: input.previous.attempt };
  }
  return input.previous.attempt < input.maxAttempts
    ? { state: "retryable", attempt: input.previous.attempt + 1 }
    : { state: "blocked", attempt: input.previous.attempt };
}
