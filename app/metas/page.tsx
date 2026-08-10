import type { Metadata } from "next";
import { getGoals } from "@/lib/goals/demo-data";
import { GoalList } from "@/components/domain/goals/goal-list";

export const metadata: Metadata = {
  title: "Metas",
  description: "Objetivos con plan, no deseos: progreso, prioridad y riesgo de cada meta.",
};

export default async function MetasPage() {
  const goals = await getGoals();
  return <GoalList goals={goals} />;
}
