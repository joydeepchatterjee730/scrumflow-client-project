import type { AiInsightsPayload } from "@/lib/api";

/** Shapes Live Workspace “AI project summary” card from `/api/ai-insights/{projectId}`. */
export function mapAiPayloadToWorkspaceCard(payload: AiInsightsPayload): {
  weeklyProgress: string;
  risks: string[];
  nextPriorities: string[];
  sprintPrediction: string;
} {
  const byType = (t: string) => payload.insights.find((i) => i.type === t);

  const weekly = byType("weekly_summary");
  const risk = byType("risk_analysis");
  const pri = byType("priority_suggestions");
  const sprint = byType("sprint_prediction");

  const risks: string[] = [];
  const rdata = risk?.data;
  if (rdata) {
    const mods = rdata.at_risk_modules as string[] | undefined;
    const factors = rdata.risk_factors as string[] | undefined;
    if (mods?.length) risks.push(...mods.map((m) => `Hot spot: ${m}`));
    if (factors?.length) risks.push(...factors);
  }
  if (!risks.length) {
    risks.push("No major structural risks detected from current signals.");
  }

  const priorities =
    (pri?.data?.suggested_priorities as string[] | undefined) ||
    payload.weekly_summary?.suggested_priorities ||
    [];

  return {
    weeklyProgress: weekly?.description ?? "Connect GitHub sync and tasks for a richer weekly narrative.",
    risks,
    nextPriorities: priorities.length ? priorities : ["Refine backlog ordering for the next sprint."],
    sprintPrediction:
      sprint?.description ?? "No sprint window matched — create an active sprint with dates to predict completion.",
  };
}
