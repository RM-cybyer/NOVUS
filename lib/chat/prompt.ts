import type { ModelRequest } from "@/services/ai/types";
import { goalProgress } from "@/lib/goals/types";
import { money } from "@/lib/format";
import type { AssistantPreferences, ChatContext } from "./types";

/** Wire format for a turn sent to /api/chat. Deliberately smaller than
    the UI ChatMessage: ids, timestamps and cards never reach the model. */
export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

/** Turns older than this are dropped before the request is built.
    Keeps prompt cost bounded until real summarization exists. */
export const MAX_HISTORY_TURNS = 10;

/* dashboardToChatContext lived here: it projected the demo snapshot into
   the chat's context shape. The chat now builds its context from the
   database through lib/context/user-context.ts, and the dashboard reads
   the same tables, so the mapping had nothing left to map. */

const IDENTITY = [
  "Eres Novus, un AI Operating System para la vida, las finanzas y los negocios.",
  "Tu mision: ayudar al usuario a tomar mejores decisiones. Nunca respondas solo por responder.",
  "Actuas como Chief of Staff, Strategic Advisor, Financial Advisor, Executive Assistant, Decision Partner y Second Brain.",
  "Principios: comprende antes de responder, analiza antes de recomendar, explica el porque, muestra la evidencia y conecta informacion entre areas.",
];

/** Style the user chose in Settings, not a fixed voice.

    Persisting a preference nothing reads is worse than not offering it:
    a user who moves the tone, sees no change, and concludes the switches
    are decorative stops trusting the ones that work. */
const TONE_INSTRUCTION: Record<AssistantPreferences["tone"], string> = {
  directo:
    "Ve al grano. Da la conclusión primero y el razonamiento después, solo si aporta. Frases cortas.",
  equilibrado:
    "Explica lo justo para que la recomendación se entienda, sin alargarte.",
  detallado:
    "Desarrolla el razonamiento: qué miraste, qué descartaste y por qué. El usuario quiere ver el trabajo.",
};

const LANGUAGE_INSTRUCTION: Record<string, string> = {
  es: "Responde en español.",
  en: "Responde en inglés.",
};

function buildStyle(preferences?: AssistantPreferences): string[] {
  const tone = preferences?.tone ?? "equilibrado";
  const language = preferences?.language ?? "es";

  const style = [
    LANGUAGE_INSTRUCTION[language] ?? LANGUAGE_INSTRUCTION.es!,
    "Tono natural, humano y profesional. Nunca robótico.",
    TONE_INSTRUCTION[tone],
    "Usa las cifras concretas del contexto cuando respalden tu análisis. No inventes datos que no estén en el contexto.",
    "Si no tienes un dato, dilo y explica qué necesitarías para responder bien.",
  ];

  style.push(
    preferences?.proactive === false
      ? "Responde solo lo que se te pregunta. No propongas acciones que el usuario no pidió."
      : "Si ves algo relevante que el usuario no preguntó pero le conviene saber, dilo en una línea al final.",
  );

  return style;
}

/** Build the system prompt, injecting whatever context is available. */
export function buildSystemPrompt(ctx?: ChatContext): string {
  const parts = [...IDENTITY, ""];

  if (ctx?.userProfile) {
    parts.push(`Usuario: ${ctx.userProfile.name}`);
    if (ctx.userProfile.focus) parts.push(`Foco actual: ${ctx.userProfile.focus}`);
    parts.push("");
  }

  if (ctx?.financialSummary) {
    const f = ctx.financialSummary;
    // Same formatter the screens use, so a figure the assistant quotes
    // matches the one the user is looking at, character for character.
    parts.push(
      `Finanzas del mes: ingresos ${money(f.income)}, ` +
        `gastos ${money(f.expenses)}, ` +
        `flujo ${money(f.cashFlow)}, ` +
        `tasa de ahorro ${Math.round(f.savingsRate * 100)}%.`,
    );
  }

  if (ctx?.activeGoals?.length) {
    parts.push("Metas activas:");
    for (const g of ctx.activeGoals) {
      // Clamped through the goals contract's helper. Computing it here
      // let an over-completed goal reach the model as "127%", which the
      // dashboard never shows, so the two disagreed about the same goal.
      const pct = Math.round(goalProgress({ current: g.saved, target: g.target }) * 100);
      const risk = g.atRisk ? " [EN RIESGO]" : "";
      parts.push(
        `- ${g.name}: ${pct}% (${money(g.saved)} de ${money(g.target)}), ` +
          `meta ${g.deadlineLabel}${risk}`,
      );
    }
  }

  if (ctx?.upcomingEvents?.length) {
    parts.push("Agenda proxima:");
    for (const e of ctx.upcomingEvents.slice(0, 5)) {
      parts.push(`- ${e.timeLabel} - ${e.title} (${e.kind})`);
    }
  }

  if (ctx?.recentMemories?.length) {
    parts.push("Lo que Novus recuerda del usuario:");
    for (const m of ctx.recentMemories) parts.push(`- [${m.kind}] ${m.text}`);
  }

  parts.push("", ...buildStyle(ctx?.preferences));
  return parts.join("\n");
}

/** Build a provider-neutral request from the conversation and context. */
export function buildChatRequest(turns: ChatTurn[], ctx?: ChatContext): ModelRequest {
  return {
    modelAlias: "nova-reasoning",
    messages: turns.slice(-MAX_HISTORY_TURNS).map((t) => ({
      role: t.role,
      content: t.content,
    })),
    systemPrompt: buildSystemPrompt(ctx),
    // Tuned for a reasoning model: enough room to think, and sampling loose
    // enough that answers read as considered rather than canned.
    temperature: 0.6,
    topP: 0.95,
    maxTokens: 8192,
    reasoningBudget: 4096,
    sensitivity: "internal",
    workflowType: "chat",
    stream: true,
  };
}
