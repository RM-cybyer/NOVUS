import type { Metadata } from "next";
import { getCategories, getOverview, getTransactions } from "@/lib/finance/demo-data";
import { OverviewSummary } from "@/components/domain/finance/overview-summary";
import { CategoryBreakdown } from "@/components/domain/finance/category-breakdown";
import { TransactionList } from "@/components/domain/finance/transaction-list";

export const metadata: Metadata = {
  title: "Movimientos",
  description: "Ingresos y gastos sin fricción: resumen, categorías y registro de movimientos.",
};

export default async function MovimientosPage() {
  const [overview, transactions, categories] = await Promise.all([
    getOverview(),
    getTransactions(),
    getCategories(),
  ]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 pt-6 pb-6">
      <header>
        <h1 className="font-display text-[28px] font-semibold tracking-(--letter-spacing-display)">
          Movimientos
        </h1>
        <p className="mt-1 text-[13px] text-(--color-text-tertiary)">
          Ingresos y gastos sin fricción
        </p>
      </header>
      <OverviewSummary overview={overview} />
      <CategoryBreakdown totals={overview.byCategory} />
      <TransactionList transactions={transactions} categories={categories} />
    </div>
  );
}
