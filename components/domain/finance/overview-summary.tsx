"use client";

import type { FinanceOverview } from "@/lib/finance/types";
import { Card, CardLabel } from "@/components/primitives/card";
import { Sparkline } from "@/components/primitives/sparkline";
import { cn } from "@/lib/utils/cn";
import { formatMoney } from "./transaction-row";

/** The four headline figures plus the cash-flow trend. Cash flow reads
    as positive or negative through its sign, not colour alone. */
export function OverviewSummary({ overview }: { overview: FinanceOverview }) {
  const positive = overview.cashFlow >= 0;
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <CardLabel>Resumen del mes</CardLabel>
        <Sparkline points={overview.trend} className="text-(--color-accent-text)" />
      </div>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <dt className="text-[11px] text-(--color-text-muted)">Ingresos</dt>
          <dd className="mt-0.5 text-[17px] font-semibold tabular-nums text-(--color-text-primary)">
            {formatMoney(overview.income)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-(--color-text-muted)">Gastos</dt>
          <dd className="mt-0.5 text-[17px] font-semibold tabular-nums text-(--color-text-primary)">
            {formatMoney(overview.expenses)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-(--color-text-muted)">Flujo de caja</dt>
          <dd
            className={cn(
              "mt-0.5 text-[17px] font-semibold tabular-nums",
              positive ? "text-(--color-accent-text)" : "text-(--color-danger-text)",
            )}
          >
            {positive ? "+" : "−"}
            {formatMoney(overview.cashFlow)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-(--color-text-muted)">Tasa de ahorro</dt>
          <dd className="mt-0.5 text-[17px] font-semibold tabular-nums text-(--color-text-primary)">
            {Math.round(overview.savingsRate * 100)}%
          </dd>
        </div>
      </dl>
      <p className="text-[11px] text-(--color-text-muted)">
        La línea muestra el flujo de caja de los últimos ocho periodos.
      </p>
    </Card>
  );
}
