import { createClient } from "@/lib/supabase/server";
import { savingsRate, type CategoryTotal, type FinanceOverview } from "@/lib/finance/types";
import type { Goal, GoalPriority, GoalStatus, GoalUnit } from "@/lib/goals/types";
import type { Memory, MemoryKind } from "@/lib/memory/types";
import { buildBriefing } from "./briefing";
import type { ActivityItem, DashboardSnapshot, RecentConversation } from "./types";

/** The dashboard's real data provider.

    Replaces lib/dashboard/demo-data.ts. Row level security scopes every
    query, so the snapshot can only ever be assembled from the caller's
    own rows.

    Reads run in parallel: the dashboard is the first thing a user sees
    after signing in, and running six queries in series would be felt. */

/** How many rows each feed pulls. Enough to fill the section, small
    enough that a long-lived account does not slow the first paint. */
const LIMITS = { goals: 20, memories: 6, conversations: 5, activity: 8 } as const;

const EMPTY_FINANCE: FinanceOverview = {
  income: 0,
  expenses: 0,
  cashFlow: 0,
  savingsRate: 0,
  byCategory: [],
  trend: [],
};

function monthStart(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

export async function getDashboardSnapshot(): Promise<DashboardSnapshot> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      userName: "",
      focus: "",
      briefing: buildBriefing([], EMPTY_FINANCE, false),
      goals: [],
      finance: EMPTY_FINANCE,
      memories: [],
      recentConversations: [],
      activity: [],
      isNewAccount: true,
    };
  }

  const [profileRes, goalsRes, txRes, catRes, memoriesRes, conversationsRes] =
    await Promise.all([
      supabase.from("profiles").select("name, focus").eq("id", user.id).maybeSingle(),
      supabase
        .from("goals")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(LIMITS.goals),
      supabase
        .from("transactions")
        .select("id, kind, amount, description, category_id, date, created_at")
        .gte("date", monthStart()),
      supabase.from("categories").select("id, name, kind, color_token, user_id, created_at"),
      supabase
        .from("memories")
        .select("id, kind, content, source_message_id, created_at, updated_at")
        .order("created_at", { ascending: false })
        .limit(LIMITS.memories),
      supabase
        .from("conversations")
        .select("id, title, updated_at")
        .order("updated_at", { ascending: false })
        .limit(LIMITS.conversations),
    ]);

  const goals: Goal[] = (goalsRes.data ?? []).map((row) => ({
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
  }));

  const memories: Memory[] = (memoriesRes.data ?? []).map((row) => ({
    id: row.id,
    kind: row.kind as MemoryKind,
    content: row.content,
    sourceMessageId: row.source_message_id,
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime(),
  }));

  const recentConversations: RecentConversation[] = (conversationsRes.data ?? []).map(
    (row) => ({
      id: row.id,
      title: row.title,
      updatedAt: new Date(row.updated_at).getTime(),
    }),
  );

  const finance = buildFinance(txRes.data ?? [], catRes.data ?? []);

  const hasData =
    goals.length > 0 || (txRes.data?.length ?? 0) > 0 || recentConversations.length > 0;

  return {
    userName: profileRes.data?.name ?? "",
    focus: profileRes.data?.focus ?? "",
    briefing: buildBriefing(goals, finance, hasData),
    goals: goals.filter((g) => g.status === "activa"),
    finance,
    memories,
    recentConversations,
    activity: buildActivity(goals, memories, recentConversations),
    isNewAccount: !hasData,
  };
}

type TxRow = {
  id: string;
  kind: string;
  amount: number;
  description: string;
  category_id: string;
  date: string;
  created_at: string;
};

type CatRow = {
  id: string;
  name: string;
  kind: string;
  color_token: string;
  user_id: string;
  created_at: string;
};

/** Totals are computed here rather than stored, so the dashboard and the
    finance surface can never disagree about the same month. */
function buildFinance(transactions: TxRow[], categories: CatRow[]): FinanceOverview {
  if (transactions.length === 0) return EMPTY_FINANCE;

  let income = 0;
  let expenses = 0;
  const expenseByCategory = new Map<string, number>();

  for (const t of transactions) {
    const amount = Number(t.amount);
    if (t.kind === "ingreso") {
      income += amount;
      continue;
    }
    expenses += amount;
    expenseByCategory.set(t.category_id, (expenseByCategory.get(t.category_id) ?? 0) + amount);
  }

  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const totals = [...expenseByCategory.entries()]
    .map(([categoryId, total]) => {
      const category = categoryById.get(categoryId);
      if (!category) return null;
      return {
        category: {
          id: category.id,
          name: category.name,
          kind: category.kind as "ingreso" | "gasto",
          colorToken: category.color_token,
        },
        total,
        share: 0,
      } satisfies CategoryTotal;
    })
    .filter((entry): entry is CategoryTotal => entry !== null)
    .sort((a, b) => b.total - a.total);

  // Share is relative to the largest category, which is what drives bar
  // widths in the UI.
  const largest = totals[0]?.total ?? 0;
  const byCategory = totals.map((entry) => ({
    ...entry,
    share: largest > 0 ? entry.total / largest : 0,
  }));

  return {
    income,
    expenses,
    cashFlow: income - expenses,
    savingsRate: savingsRate(income, expenses),
    byCategory,
    trend: buildTrend(transactions),
  };
}

/** Cumulative cash flow across the month, oldest first, for the
    sparkline. Eight buckets regardless of month length, so the shape is
    comparable between months. */
function buildTrend(transactions: TxRow[]): number[] {
  const buckets = new Array(8).fill(0) as number[];
  const dates = transactions.map((t) => new Date(t.date).getTime());
  const first = Math.min(...dates);
  const last = Math.max(...dates);
  const span = Math.max(last - first, 1);

  for (const t of transactions) {
    const position = (new Date(t.date).getTime() - first) / span;
    const index = Math.min(Math.floor(position * 8), 7);
    const signed = t.kind === "ingreso" ? Number(t.amount) : -Number(t.amount);
    buckets[index] = (buckets[index] ?? 0) + signed;
  }

  let running = 0;
  return buckets.map((value) => {
    running += value;
    return running;
  });
}

/** One merged feed from four sources, newest first. */
function buildActivity(
  goals: Goal[],
  memories: Memory[],
  conversations: RecentConversation[],
): ActivityItem[] {
  const items: ActivityItem[] = [
    ...goals.map((g) => ({
      id: `goal-${g.id}`,
      kind: "meta" as const,
      text: `Actualizaste ${g.name}`,
      at: g.updatedAt,
      href: "/metas",
    })),
    ...memories.map((m) => ({
      id: `memory-${m.id}`,
      kind: "memoria" as const,
      text: `Novus aprendió: ${m.content}`,
      at: m.createdAt,
      href: "/memoria",
    })),
    ...conversations.map((c) => ({
      id: `conversation-${c.id}`,
      kind: "conversacion" as const,
      text: c.title,
      at: c.updatedAt,
      href: `/c/${c.id}`,
    })),
  ];

  return items.sort((a, b) => b.at - a.at).slice(0, LIMITS.activity);
}
