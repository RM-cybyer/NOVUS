import { goalProgress, isGoalAtRisk, type Goal } from "@/lib/goals/types";
import type { FinanceOverview } from "@/lib/finance/types";
import type { Briefing, BriefingItem } from "./types";

/** The daily briefing: the "intelligent recommendations" the MVP scope
    asks the dashboard for.

    Derived by rule from the user's real data, not by asking a model.
    Three reasons. It has to be right -- a briefing that hallucinates a
    number the user can check on the same screen destroys trust in
    everything else. It loads with the page, and a model call would put
    seconds between the user and their own dashboard. And it costs
    nothing per view.

    The assistant's judgement belongs in the chat, where the user asked
    for it. */

/** Below this, a category is not worth calling out. */
const CONCENTRATION_THRESHOLD = 0.4;

function money(value: number): string {
  return `$${Math.round(value).toLocaleString("es")}`;
}

export function buildBriefing(
  goals: Goal[],
  finance: FinanceOverview,
  hasData: boolean,
): Briefing {
  if (!hasData) {
    return {
      summary:
        "Novus todavía no sabe nada de ti. En cuanto registres una meta o un movimiento, este espacio empieza a trabajar.",
      items: [],
    };
  }

  const items: BriefingItem[] = [];

  // Ordered by how much a decision is owed, not by section: a goal about
  // to be missed matters more than a category that ran hot.
  const atRisk = goals.filter((g) => g.status === "activa" && isGoalAtRisk(g));

  for (const goal of atRisk.slice(0, 2)) {
    const pct = Math.round(goalProgress(goal) * 100);
    items.push({
      kind: "goal-risk",
      text: `${goal.name} va al ${pct}% y su fecha está encima. Sin un aporte pronto, no llega.`,
      actionLabel: "Revisar la meta",
      actionHref: "/metas",
    });
  }

  if (finance.cashFlow < 0) {
    items.push({
      kind: "finance-alert",
      text: `Este mes gastaste ${money(Math.abs(finance.cashFlow))} más de lo que ingresaste.`,
      actionLabel: "Ver movimientos",
      actionHref: "/movimientos",
    });
  }

  const biggest = finance.byCategory[0];
  if (biggest && finance.expenses > 0) {
    const share = biggest.total / finance.expenses;
    if (share >= CONCENTRATION_THRESHOLD) {
      items.push({
        kind: "finance-alert",
        text: `${biggest.category.name} concentra el ${Math.round(share * 100)}% de tus gastos (${money(biggest.total)}).`,
        actionLabel: "Ver movimientos",
        actionHref: "/movimientos",
      });
    }
  }

  // Only offered once nothing is wrong: leading with an opportunity while
  // a goal is failing reads as not having looked.
  if (items.length === 0 && finance.cashFlow > 0) {
    const closest = [...goals]
      .filter((g) => g.status === "activa" && goalProgress(g) < 1)
      .sort((a, b) => goalProgress(b) - goalProgress(a))[0];

    if (closest) {
      items.push({
        kind: "opportunity",
        text: `Te sobraron ${money(finance.cashFlow)} este mes. Aplicados a ${closest.name} la acercan bastante.`,
        actionLabel: "Ver la meta",
        actionHref: "/metas",
      });
    }
  }

  return { summary: buildSummary(finance, atRisk.length), items };
}

function buildSummary(finance: FinanceOverview, atRiskCount: number): string {
  const parts: string[] = [];

  if (finance.income > 0 || finance.expenses > 0) {
    const rate = Math.round(finance.savingsRate * 100);
    parts.push(
      finance.cashFlow >= 0
        ? `Vas ${money(finance.cashFlow)} arriba este mes, con una tasa de ahorro del ${rate}%.`
        : `Vas ${money(Math.abs(finance.cashFlow))} abajo este mes.`,
    );
  }

  if (atRiskCount > 0) {
    parts.push(
      atRiskCount === 1
        ? "Una meta necesita una decisión."
        : `${atRiskCount} metas necesitan una decisión.`,
    );
  } else if (parts.length > 0) {
    parts.push("Ninguna meta está en riesgo.");
  }

  return parts.join(" ") || "Todo tranquilo por ahora.";
}
