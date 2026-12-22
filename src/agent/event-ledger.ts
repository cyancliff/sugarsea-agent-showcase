export type AgentEvent = Readonly<{
  id: string;
  scope: string;
  kind: "message" | "heartbeat";
  occurredAt: string;
}>;

export type EventResult<T> = Readonly<{
  eventId: string;
  duplicate: boolean;
  value?: T;
}>;

/** A small in-memory reference for the production event-ledger contract. */
export class IdempotentEventRunner {
  private readonly completed = new Map<string, unknown>();
  private readonly inFlight = new Map<string, Promise<unknown>>();

  async run<T>(event: AgentEvent, handle: (event: AgentEvent) => Promise<T>): Promise<EventResult<T>> {
    const prior = this.completed.get(event.id);
    if (this.completed.has(event.id)) {
      return { eventId: event.id, duplicate: true, value: prior as T };
    }

    const current = this.inFlight.get(event.id);
    if (current) {
      return { eventId: event.id, duplicate: true, value: await current as T };
    }

    const promise = handle(event);
    this.inFlight.set(event.id, promise);
    try {
      const value = await promise;
      this.completed.set(event.id, value);
      return { eventId: event.id, duplicate: false, value };
    } finally {
      if (this.inFlight.get(event.id) === promise) this.inFlight.delete(event.id);
    }
  }
}

export type TickOutcome = Readonly<{
  status: "completed" | "skipped" | "degraded";
  reason: string;
}>;

export async function runBoundedTick(input: Readonly<{
  deadlineMs: number;
  work: (signal: AbortSignal) => Promise<TickOutcome>;
}>): Promise<TickOutcome> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<TickOutcome>((resolve) => {
    timer = setTimeout(() => {
      controller.abort("tick_deadline");
      resolve({ status: "degraded", reason: "tick_deadline" });
    }, Math.max(1, input.deadlineMs));
  });
  const work = input.work(controller.signal).catch((error: unknown) => {
    if (controller.signal.aborted) return { status: "degraded", reason: "tick_deadline" } as const;
    throw error;
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
