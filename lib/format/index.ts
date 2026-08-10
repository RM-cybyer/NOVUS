/** One place for the formats the whole product speaks in.

    Before this, money was written three ways depending on the screen --
    `$2.780` in the modules, `$2780` on the dashboard, and a third in the
    prompt -- so the same goal read differently in three places. Dates had
    four conventions and relative times had three sets of thresholds.

    Nothing formats a value inline any more. If a format needs to change,
    it changes here or it drifts again. */

/** Money, as the product writes it: thousands separated, no decimals.
    Amounts in NOVUS are whole-currency figures a person recognises, and
    cents add noise without adding meaning at that scale. */
export function money(value: number): string {
  return `$${Math.round(value).toLocaleString("es-ES")}`;
}

/** Money with an explicit sign, for values whose direction matters.
    The sign carries the meaning so colour never has to carry it alone. */
export function signedMoney(value: number): string {
  const sign = value < 0 ? "−" : "+";
  return `${sign}${money(Math.abs(value))}`;
}

/** A count against its target: "8 de 12". Goals are not always money. */
export function count(current: number, target: number): string {
  return `${Math.round(current)} de ${Math.round(target)}`;
}

/** An ISO date as a short, readable day: "31 dic 2026". */
export function shortDate(iso: string | null, fallback = "sin fecha"): string {
  if (!iso) return fallback;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** A month and year, for deadlines where the day adds nothing: "dic 2026". */
export function monthYear(iso: string | null, fallback = "sin fecha"): string {
  if (!iso) return fallback;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString("es-ES", { month: "short", year: "numeric" });
}

/** How long ago something happened, in the words a person would use.

    One set of thresholds for the whole product: three screens used to
    disagree about when "hace 3 días" became a date. */
export function relativeTime(timestamp: number, now: number = Date.now()): string {
  const minutes = Math.floor((now - timestamp) / 60_000);

  if (minutes < 1) return "ahora";
  if (minutes < 60) return `hace ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;

  const days = Math.floor(hours / 24);
  if (days === 1) return "ayer";
  if (days < 7) return `hace ${days} días`;

  return new Date(timestamp).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
  });
}

/** A timestamp as a readable date, for created/updated metadata. */
export function timestampDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Labels for memory kinds. Five components carried their own copy of
    this map and one of them was missing `meta`, so a memory of that kind
    rendered blank there. */
export const MEMORY_KIND_LABEL = {
  meta: "Meta",
  dato: "Dato",
  preferencia: "Preferencia",
  decision: "Decisión",
} as const;

/** Labels for goal and project priority. */
export const PRIORITY_LABEL = {
  alta: "Alta",
  media: "Media",
  baja: "Baja",
} as const;
