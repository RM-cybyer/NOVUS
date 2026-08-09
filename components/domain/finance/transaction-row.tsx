"use client";

import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { Category, Transaction } from "@/lib/finance/types";
import { cn } from "@/lib/utils/cn";

/* Shared formatters for the finance surface. They live with the row -
   the lowest component that needs them - so summary, breakdown and
   list all render the same numbers and dates. */

const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/* Manual grouping because es locales skip the separator on 4-digit
   numbers; the product format is always "$2.780". */
export function formatMoney(value: number): string {
  const grouped = Math.round(Math.abs(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `$${grouped}`;
}

/** ISO date -> "9 ago 2026". Parsed by hand so the label never shifts
    a day across timezones. */
export function formatDateLabel(iso: string): string {
  const [year, month, day] = iso.split("-");
  const monthLabel = MONTHS_ES[Number(month) - 1];
  if (!year || !day || !monthLabel) return iso;
  return `${Number(day)} ${monthLabel} ${year}`;
}

/** One transaction. Direction is encoded three ways - icon with a
    label, sign and colour - so it never depends on colour alone. */
export function TransactionRow({
  transaction,
  category,
}: {
  transaction: Transaction;
  category: Category | undefined;
}) {
  const isIncome = transaction.kind === "ingreso";
  return (
    <li className="flex min-h-11 items-center gap-3 border-b border-(--color-border) py-2.5 last:border-b-0">
      {isIncome ? (
        <ArrowDownLeft className="size-4.5 shrink-0 text-(--color-accent-text)" aria-label="Ingreso" />
      ) : (
        <ArrowUpRight className="size-4.5 shrink-0 text-(--color-text-tertiary)" aria-label="Gasto" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] text-(--color-text-secondary)">
          {transaction.description}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-(--color-text-muted)">
          {category && (
            <span className="flex items-center gap-1">
              <span
                aria-hidden
                className="size-1.5 rounded-full"
                style={{ backgroundColor: `var(${category.colorToken})` }}
              />
              {category.name}
            </span>
          )}
          <span>{formatDateLabel(transaction.date)}</span>
        </span>
      </span>
      <span
        className={cn(
          "shrink-0 text-right text-[13.5px] font-semibold tabular-nums",
          isIncome ? "text-(--color-accent-text)" : "text-(--color-text-secondary)",
        )}
      >
        {isIncome ? "+" : "−"}
        {formatMoney(transaction.amount)}
      </span>
    </li>
  );
}
