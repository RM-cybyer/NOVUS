/** Dashboard contracts.

    Every section here is backed by a real table. Sections that had no
    data source were removed rather than kept on invented numbers: a
    dashboard where some figures are real and others are not is worse
    than the demo it replaced, because nothing on screen says which is
    which.

    Removed with the demo provider: priorities, agenda, business and
    notifications. Calendar and Business OS are deferred in
    `blueprints/mvp-scope.md`, so their data will not exist for a while.

    Shapes are imported from the module that owns them instead of being
    restated, so the dashboard cannot drift from the surface it summarises. */

import type { Goal } from "@/lib/goals/types";
import type { FinanceOverview } from "@/lib/finance/types";
import type { Memory } from "@/lib/memory/types";

/** Load state of a dashboard section, consumed by SectionCard. */
export type SectionStatus = "ready" | "loading" | "empty" | "error" | "offline";

export type BriefingKind = "goal-risk" | "finance-alert" | "opportunity" | "info";

export interface BriefingItem {
  kind: BriefingKind;
  text: string;
  actionLabel: string;
  actionHref: string;
}

export interface Briefing {
  summary: string;
  items: BriefingItem[];
}

/** A conversation, as the dashboard lists it. */
export interface RecentConversation {
  id: string;
  title: string;
  updatedAt: number;
}

export type ActivityKind = "meta" | "movimiento" | "memoria" | "conversacion";

/** One thing that happened, for the activity feed. Deliberately flat:
    the feed merges four sources and only needs to render, not navigate
    back into each domain's full shape. */
export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  text: string;
  at: number;
  href?: string;
}

export interface DashboardSnapshot {
  userName: string;
  focus: string;
  briefing: Briefing;
  goals: Goal[];
  finance: FinanceOverview;
  memories: Memory[];
  recentConversations: RecentConversation[];
  activity: ActivityItem[];
  /** True when the account has no goals, transactions or conversations.
      The dashboard shows onboarding rather than a grid of zeroes. */
  isNewAccount: boolean;
}
