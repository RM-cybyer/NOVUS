import { createClient } from "@/lib/supabase/server";
import type { Goal, GoalPriority, GoalStatus, GoalUnit } from "./types";

/** Real reads for the goals surface.

    Replaces lib/goals/demo-data.ts, keeping the same signatures so the
    UI built against the local provider did not change: that was the
    point of the seam.

    Row level security scopes every query, so no filter by user_id. */

/** Sort key for priority. The column stores Spanish words, and ordering
    by them alphabetically gives alta, baja, media -- which reads as a
    priority order but is not one. */
const PRIORITY_RANK: Record<GoalPriority, number> = { alta: 0, media: 1, baja: 2 };

type GoalRow = {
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
};

export function rowToGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    // numeric columns arrive as strings over the wire.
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

export async function getGoals(): Promise<Goal[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("goals").select("*");

  return (data ?? [])
    .map(rowToGoal)
    .sort(
      (a, b) =>
        PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
        b.updatedAt - a.updatedAt,
    );
}

export async function getGoal(id: string): Promise<Goal | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("goals").select("*").eq("id", id).maybeSingle();

  return data ? rowToGoal(data) : null;
}
