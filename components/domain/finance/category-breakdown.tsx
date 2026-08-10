"use client";

import type { CategoryTotal } from "@/lib/finance/types";
import { Card, CardLabel } from "@/components/primitives/card";
import { formatMoney } from "./transaction-row";

/** Expense categories with totals. The bar width is `share` (relative
    to the largest category) and the percentage is also written out, so
    the bar is never the only encoding. Dots and bars resolve
    `colorToken` through the token system - never a hex value. */
export function CategoryBreakdown({ totals }: { totals: CategoryTotal[] }) {
  return (
    <Card className="flex flex-col gap-3">
      <CardLabel>Gastos por categoría</CardLabel>
      <ul className="flex flex-col gap-3">
        {totals.map(({ category, total, share }) => {
          const pct = Math.round(share * 100);
          return (
            <li key={category.id} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-[12.5px]">
                <span className="flex min-w-0 items-center gap-1.5 text-(--color-text-secondary)">
                  <span
                    aria-hidden
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: `var(${category.colorToken})` }}
                  />
                  <span className="truncate">{category.name}</span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-(--color-text-secondary)">
                  {formatMoney(total)}
                  <span className="font-normal text-(--color-text-muted)"> · {pct}%</span>
                </span>
              </div>
              <div
                role="img"
                aria-label={`${category.name}: ${pct}% respecto a la categoría mayor`}
                className="h-1.5 w-full overflow-hidden rounded-full bg-(--color-surface-raised)"
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${share * 100}%`, backgroundColor: `var(${category.colorToken})` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
