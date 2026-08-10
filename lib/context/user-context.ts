import { createClient } from "@/lib/supabase/server";
import { goalProgress, isGoalAtRisk, type Goal, type GoalPriority, type GoalStatus, type GoalUnit } from "@/lib/goals/types";
import { savingsRate } from "@/lib/finance/types";
import type {
  AssistantPreferences,
  ChatContext,
  GoalSnapshot,
  MemorySnapshot,
} from "@/lib/chat/types";

/** Builds the context the assistant reasons over, from the signed-in
    user's real data.

    Replaces the demo snapshot that stood in until the database existed.
    Every query is scoped by row level security, so a user can only ever
    assemble their own context -- there is no user_id filter to forget.

    The privacy flags in user_settings gate each area. Turning finances
    off must actually stop the numbers reaching the model, not just hide
    a card, so the gate lives here rather than in the UI. */

/** How many memories reach the prompt. The whole store would crowd out
    the conversation; the newest carry the most signal. */
const MEMORY_LIMIT = 12;

/** A goal row as stored, narrowed to the domain union types. */
function toGoal(row: {
  id: string;
  name: string;
  description: string;
  target: number;
  current: number;
  unit: string;
  deadline: string | null;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
}): Goal {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    target: Number(row.target),
    current: Number(row.current),
    unit: row.unit as GoalUnit,
    deadline: row.deadline,
    priority: row.priority as GoalPriority,
    status: row.status as GoalStatus,
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

/** The chat's goal shape still speaks in target/saved because the prompt
    reads that way; `saved` is the goal's current value. */
function toGoalSnapshot(goal: Goal): GoalSnapshot {
  return {
    id: goal.id,
    name: goal.name,
    target: goal.target,
    saved: goal.current,
    deadlineLabel: goal.deadline
      ? new Date(goal.deadline).toLocaleDateString("es", { month: "short", year: "numeric" })
      : "sin fecha",
    atRisk: isGoalAtRisk(goal),
  };
}

export async function buildUserContext(): Promise<ChatContext> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return {};

  const [profileResult, settingsResult] = await Promise.all([
    supabase.from("profiles").select("name, focus").eq("id", user.id).maybeSingle(),
    supabase
      .from("user_settings")
      .select(
        "use_finances, use_goals, use_memory, ai_tone, ai_language, proactive_suggestions",
      )
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const profile = profileResult.data;
  // Absent settings means a row that has not been provisioned yet. Default
  // to sharing nothing rather than to sharing everything.
  const settings = settingsResult.data ?? {
    use_finances: false,
    use_goals: false,
    use_memory: false,
    ai_tone: "equilibrado",
    ai_language: "es",
    proactive_suggestions: true,
  };

  const context: ChatContext = {
    preferences: {
      tone: settings.ai_tone as AssistantPreferences["tone"],
      language: settings.ai_language,
      proactive: settings.proactive_suggestions,
    },
  };

  if (profile) {
    context.userProfile = {
      name: profile.name || "",
      ...(profile.focus ? { focus: profile.focus } : {}),
    };
  }

  const [goalsResult, txResult, memoriesResult] = await Promise.all([
    // Not ordered by priority in SQL: the column stores Spanish words,
    // and ordering by them alphabetically gives alta, baja, media. The
    // sort below is by risk anyway, which matters more here.
    settings.use_goals
      ? supabase.from("goals").select("*").eq("status", "activa")
      : Promise.resolve({ data: null }),

    settings.use_finances
      ? supabase.from("transactions").select("kind, amount, date").gte("date", monthStart())
      : Promise.resolve({ data: null }),

    settings.use_memory
      ? supabase
          .from("memories")
          .select("kind, content")
          .order("created_at", { ascending: false })
          .limit(MEMORY_LIMIT)
      : Promise.resolve({ data: null }),
  ]);

  if (goalsResult.data?.length) {
    const goals = goalsResult.data.map(toGoal);
    // At-risk goals first: if the prompt is ever truncated, the ones that
    // need a decision should be what survives.
    goals.sort((a, b) => {
      const risk = Number(isGoalAtRisk(b)) - Number(isGoalAtRisk(a));
      return risk !== 0 ? risk : goalProgress(a) - goalProgress(b);
    });
    context.activeGoals = goals.map(toGoalSnapshot);
  }

  if (txResult.data?.length) {
    let income = 0;
    let expenses = 0;
    for (const t of txResult.data) {
      const amount = Number(t.amount);
      if (t.kind === "ingreso") income += amount;
      else expenses += amount;
    }
    context.financialSummary = {
      income,
      expenses,
      cashFlow: income - expenses,
      savingsRate: savingsRate(income, expenses),
    };
  }

  if (memoriesResult.data?.length) {
    context.recentMemories = memoriesResult.data.map(
      (m): MemorySnapshot => ({
        kind: m.kind as MemorySnapshot["kind"],
        text: m.content,
      }),
    );
  }

  return context;
}

/** First day of the current month as an ISO date. */
function monthStart(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}
