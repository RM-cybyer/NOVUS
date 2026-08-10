import { createClient } from "@/lib/supabase/server";
import {
  netFlow,
  savingsRate,
  type Category,
  type CategoryTotal,
  type FinanceOverview,
  type Transaction,
  type TransactionKind,
} from "./types";

/** Real reads for the finance surface.

    Replaces lib/finance/demo-data.ts, keeping the same signatures so the
    UI built against the local provider did not change: that was the
    point of the seam.

    Row level security scopes every query, so no filter by user_id. */

type TransactionRow = {
  id: string;
  kind: string;
  amount: number | string;
  description: string;
  category_id: string;
  date: string;
  created_at: string;
};

type CategoryRow = {
  id: string;
  name: string;
  kind: string;
  color_token: string;
};

const EMPTY_OVERVIEW: FinanceOverview = {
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

export function rowToTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    kind: row.kind as TransactionKind,
    // numeric columns arrive as strings over the wire.
    amount: Number(row.amount),
    description: row.description,
    categoryId: row.category_id,
    date: row.date,
    createdAt: new Date(row.created_at).getTime(),
  };
}

export function rowToCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind as TransactionKind,
    colorToken: row.color_token,
  };
}

export async function getTransactions(): Promise<Transaction[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("transactions")
    .select("id, kind, amount, description, category_id, date, created_at")
    .gte("date", monthStart())
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  return (data ?? []).map(rowToTransaction);
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, name, kind, color_token")
    .order("kind", { ascending: true })
    .order("name", { ascending: true });

  return (data ?? []).map(rowToCategory);
}

/** Cumulative cash flow across the month, oldest first, for the
    sparkline. Eight buckets regardless of month length, so the shape is
    comparable between months. */
function buildTrend(transactions: Transaction[]): number[] {
  if (transactions.length === 0) return [];

  const buckets = new Array(8).fill(0) as number[];
  const dates = transactions.map((t) => new Date(t.date).getTime());
  const first = Math.min(...dates);
  const last = Math.max(...dates);
  const span = Math.max(last - first, 1);

  for (const t of transactions) {
    const position = (new Date(t.date).getTime() - first) / span;
    const index = Math.min(Math.floor(position * 8), 7);
    const signed = t.kind === "ingreso" ? t.amount : -t.amount;
    buckets[index] = (buckets[index] ?? 0) + signed;
  }

  let running = 0;
  return buckets.map((value) => {
    running += value;
    return running;
  });
}

export async function getOverview(): Promise<FinanceOverview> {
  const [transactions, categories] = await Promise.all([getTransactions(), getCategories()]);
  if (transactions.length === 0) return EMPTY_OVERVIEW;

  const income = transactions
    .filter((t) => t.kind === "ingreso")
    .reduce((acc, t) => acc + t.amount, 0);
  const expenses = transactions
    .filter((t) => t.kind === "gasto")
    .reduce((acc, t) => acc + t.amount, 0);

  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const expenseByCategory = new Map<string, number>();
  for (const t of transactions) {
    if (t.kind !== "gasto") continue;
    expenseByCategory.set(t.categoryId, (expenseByCategory.get(t.categoryId) ?? 0) + t.amount);
  }

  const totals = [...expenseByCategory.entries()]
    .map(([categoryId, total]) => {
      const category = categoryById.get(categoryId);
      if (!category) return null;
      return { category, total };
    })
    .filter((entry): entry is { category: Category; total: number } => entry !== null)
    .sort((a, b) => b.total - a.total);

  const largest = totals[0]?.total ?? 0;
  const byCategory: CategoryTotal[] = totals.map(({ category, total }) => ({
    category,
    total,
    share: largest > 0 ? total / largest : 0,
  }));

  return {
    income,
    expenses,
    cashFlow: netFlow(transactions),
    savingsRate: savingsRate(income, expenses),
    byCategory,
    trend: buildTrend(transactions),
  };
}
