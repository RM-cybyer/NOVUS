import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGoal } from "@/lib/goals/demo-data";
import { GoalDetail } from "@/components/domain/goals/goal-detail";

export const metadata: Metadata = { title: "Meta" };

export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const goal = await getGoal(id);
  if (!goal) notFound();
  return <GoalDetail goal={goal} />;
}
