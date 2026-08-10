import { createClient } from "@/lib/supabase/server";
import type { FinanceOverview } from "@/lib/finance/types";
import { getOverview } from "@/lib/finance/queries";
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

  const [profileRes, goalsRes, finance, memoriesRes, conversationsRes] =
    await Promise.all([
      supabase.from("profiles").select("name, focus").eq("id", user.id).maybeSingle(),
      supabase
        .from("goals")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(LIMITS.goals),
      // The finance module owns this computation. The dashboard had its
      // own copy that agreed with it today and would have drifted the
      // first time either changed.
      getOverview(),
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

  const hasData =
    goals.length > 0 ||
    finance.income > 0 ||
    finance.expenses > 0 ||
    recentConversations.length > 0;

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

/** One merged feed from three sources, newest first.

    A goal reports "creaste" or "actualizaste" by comparing its two
    timestamps: reporting an update on a goal the user just created was a
    small lie the feed told on every first visit. */
function buildActivity(
  goals: Goal[],
  memories: Memory[],
  conversations: RecentConversation[],
): ActivityItem[] {
  /* Within this window a goal's updated_at is treated as the echo of its
     own insert rather than a separate edit. */
  const CREATION_WINDOW_MS = 2_000;

  const items: ActivityItem[] = [
    ...goals.map((g) => ({
      id: `goal-${g.id}`,
      kind: "meta" as const,
      text:
        g.updatedAt - g.createdAt < CREATION_WINDOW_MS
          ? `Creaste ${g.name}`
          : `Actualizaste ${g.name}`,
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
