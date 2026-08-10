"use client";

import dynamic from "next/dynamic";
import type { DashboardSnapshot } from "@/lib/dashboard/types";
import { GreetingHeader, AiBriefingCard } from "./briefing";
import { GoalsCard, RecentConversationsCard } from "./planning";
import { FinanceOverviewCard } from "./finance";
import { QuickActions } from "./quick-actions";
import { Skeleton } from "@/components/primitives/skeleton";

/* Below-the-fold sections load lazily to keep the first paint light. */
const sectionFallback = <Skeleton className="h-40 w-full rounded-(--radius-2xl)" />;

const MemoryInsightsCard = dynamic(
  () => import("./awareness").then((m) => m.MemoryInsightsCard),
  { loading: () => sectionFallback },
);
const ActivityCard = dynamic(() => import("./awareness").then((m) => m.ActivityCard), {
  loading: () => sectionFallback,
});

/** Mission Control. Mobile-first single column; two columns from lg
    (decisions left, awareness right).

    Every section is backed by a real table. The sections that had no
    data source -- priorities, agenda, business, notifications -- were
    removed with the demo provider rather than kept on invented numbers. */
export function DashboardView({ data }: { data: DashboardSnapshot }) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 pb-6 md:gap-5">
      <GreetingHeader name={data.userName} focus={data.focus} />
      <AiBriefingCard briefing={data.briefing} />

      <div className="grid grid-cols-1 items-start gap-4 md:gap-5 lg:grid-cols-[3fr_2fr]">
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          <GoalsCard goals={data.goals} delay={0.12} />
          <FinanceOverviewCard finance={data.finance} delay={0.18} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 md:gap-5">
          <RecentConversationsCard conversations={data.recentConversations} delay={0.15} />
          <MemoryInsightsCard memories={data.memories} delay={0.21} />
          <ActivityCard items={data.activity} delay={0.24} />
        </div>
      </div>

      <QuickActions />
    </div>
  );
}
