export type MessageContext = Readonly<{
  text: string;
  lane: "responsive" | "opportunity" | "ambient" | "ignore";
  explicitlyMentionsAgent: boolean;
  addressedToOther: boolean;
  recentlyReplied: boolean;
  highRisk: boolean;
  enabled: boolean;
  budgetAvailable: boolean;
}>;

export type GateDecision = Readonly<{
  allowed: boolean;
  reason:
    | "disabled"
    | "not_addressed"
    | "addressed_to_other"
    | "high_risk"
    | "budget_exhausted"
    | "cooldown"
    | "eligible";
}>;

/** Eligibility is separate from generation and delivery. */
export function decideReply(context: MessageContext): GateDecision {
  if (!context.enabled) return { allowed: false, reason: "disabled" };
  if (context.addressedToOther) return { allowed: false, reason: "addressed_to_other" };
  if (context.highRisk) return { allowed: false, reason: "high_risk" };
  if (!context.budgetAvailable) return { allowed: false, reason: "budget_exhausted" };
  if (context.lane === "ignore") return { allowed: false, reason: "not_addressed" };
  if (context.lane === "ambient" && context.recentlyReplied && !context.explicitlyMentionsAgent) {
    return { allowed: false, reason: "cooldown" };
  }
  return { allowed: true, reason: "eligible" };
}
