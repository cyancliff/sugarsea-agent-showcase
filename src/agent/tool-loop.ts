type Call = Readonly<{ name: "lookup"; query: string }>;
type Turn = { call: Call } | { sources: readonly string[] };
type Observation = Readonly<{ call: Call; source: string; text: string }>;

export type LoopOptions = {
  maxToolRounds: number;
  timeoutMs: number;
  signal?: AbortSignal;
  model: (history: readonly Observation[], delta: (text: string) => void, signal: AbortSignal) => Promise<Turn>;
  lookup: (query: string, signal: AbortSignal) => Promise<string>;
};

export type LoopResult =
  | { status: "answered"; text: string; evidence: Observation[] }
  | { status: "budget_exhausted" | "invalid_source" | "deadline" | "cancelled" };

/** One read-only function per round. Only the validated final turn publishes text. */
export async function runToolLoop(options: LoopOptions): Promise<LoopResult> {
  const { maxToolRounds, timeoutMs } = options;
  if (!Number.isSafeInteger(maxToolRounds) || maxToolRounds < 0 ||
      !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2_147_483_647) {
    throw new RangeError("Invalid tool loop budget");
  }
  const clock = new AbortController();
  const signal = AbortSignal.any([clock.signal, ...(options.signal ? [options.signal] : [])]);
  const expires = performance.now() + timeoutMs;
  const timer = setTimeout(() => clock.abort(), timeoutMs);
  const history: Observation[] = [];

  // Check elapsed time even if a busy event loop delays the timer callback.
  function checkpoint() {
    if (performance.now() >= expires) clock.abort();
    signal.throwIfAborted();
  }

  async function run(): Promise<LoopResult> {
    for (;;) {
      checkpoint();
      const chunks: string[] = [];
      const turn = await options.model([...history], text => chunks.push(text), signal);
      checkpoint();
      if ("call" in turn) {
        if (history.length >= maxToolRounds) return { status: "budget_exhausted" };
        const call = Object.freeze({ ...turn.call });
        const text = await options.lookup(call.query, signal);
        checkpoint();
        history.push(Object.freeze({ call, text, source: "s" + (history.length + 1) }));
        continue;
      }

      const evidence = history.filter(item => turn.sources.includes(item.source));
      if (evidence.length !== new Set(turn.sources).size) return { status: "invalid_source" };
      return { status: "answered", text: chunks.join(""), evidence };
    }
  }

  // Return promptly even if a provider ignores cancellation. Fence its late result above.
  let onAbort!: () => void;
  const interrupted = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    return await Promise.race([run(), interrupted]);
  } catch (error) {
    if (!signal.aborted) throw error;
    return { status: signal.reason === clock.signal.reason ? "deadline" : "cancelled" };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onAbort);
  }
}
