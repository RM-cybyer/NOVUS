import { type Category, type CategoryTotal, type FinanceOverview, type Transaction, netFlow, savingsRate } from "./types";

/** Local, deterministic snapshot provider.
    INTEGRATION SEAM: replace the body with the real data layer
    (Supabase + runtime engines) keeping the same signature. */

const CATEGORIES: Category[] = [
  { id: "salario", name: "Salario", kind: "ingreso", colorToken: "--color-accent" },
  { id: "freelance", name: "Freelance", kind: "ingreso", colorToken: "--color-accent-text" },
  { id: "compras", name: "Compras", kind: "gasto", colorToken: "--color-danger-text" },
  { id: "hogar", name: "Hogar", kind: "gasto", colorToken: "--color-accent" },
  { id: "comida", name: "Comida", kind: "gasto", colorToken: "--color-accent-text" },
  { id: "transporte", name: "Transporte", kind: "gasto", colorToken: "--color-text-tertiary" },
  { id: "suscripciones", name: "Suscripciones", kind: "gasto", colorToken: "--color-text-muted" },
];

/* Deterministic creation timestamp inside the seeded month; the hour
   keeps within-day ordering stable. */
function ts(day: number, hour: number): number {
  return Date.UTC(2026, 7, day, hour);
}

/* August 2026 so far. The sums reconcile with the dashboard: income
   $3.050, expenses $2.465, cash flow $585, with Compras visibly the
   largest expense ($820, the anomaly the dashboard flags).

   The dashboard also quotes a 28% savings rate, but with the contract's
   formula those four figures cannot coexist: (3050 - 2465) / 3050 is
   ~19%. The arithmetic identity income - expenses = cashFlow wins here
   and the rate derives from the helper. */
const TRANSACTIONS: Transaction[] = [
  { id: "t01", kind: "ingreso", amount: 2400, description: "Salario mensual", categoryId: "salario", date: "2026-08-01", createdAt: ts(1, 9) },
  { id: "t02", kind: "ingreso", amount: 400, description: "Proyecto freelance Atropos", categoryId: "freelance", date: "2026-08-05", createdAt: ts(5, 10) },
  { id: "t03", kind: "ingreso", amount: 250, description: "Retainer Moira Studio", categoryId: "freelance", date: "2026-08-08", createdAt: ts(8, 11) },

  { id: "t04", kind: "gasto", amount: 185, description: "Zapatillas de running", categoryId: "compras", date: "2026-08-02", createdAt: ts(2, 12) },
  { id: "t05", kind: "gasto", amount: 240, description: "Auriculares nuevos", categoryId: "compras", date: "2026-08-03", createdAt: ts(3, 13) },
  { id: "t06", kind: "gasto", amount: 95, description: "Ropa de oficina", categoryId: "compras", date: "2026-08-04", createdAt: ts(4, 14) },
  { id: "t07", kind: "gasto", amount: 120, description: "Regalo de cumpleaños", categoryId: "compras", date: "2026-08-06", createdAt: ts(6, 15) },
  { id: "t08", kind: "gasto", amount: 60, description: "Libros técnicos", categoryId: "compras", date: "2026-08-07", createdAt: ts(7, 16) },
  { id: "t09", kind: "gasto", amount: 120, description: "Accesorios para el escritorio", categoryId: "compras", date: "2026-08-09", createdAt: ts(9, 10) },

  { id: "t10", kind: "gasto", amount: 520, description: "Alquiler de agosto", categoryId: "hogar", date: "2026-08-01", createdAt: ts(1, 10) },
  { id: "t11", kind: "gasto", amount: 110, description: "Factura de electricidad", categoryId: "hogar", date: "2026-08-04", createdAt: ts(4, 9) },
  { id: "t12", kind: "gasto", amount: 70, description: "Factura de agua", categoryId: "hogar", date: "2026-08-06", createdAt: ts(6, 9) },

  { id: "t13", kind: "gasto", amount: 52, description: "Supermercado semanal", categoryId: "comida", date: "2026-08-01", createdAt: ts(1, 18) },
  { id: "t14", kind: "gasto", amount: 38, description: "Almuerzo con cliente", categoryId: "comida", date: "2026-08-02", createdAt: ts(2, 14) },
  { id: "t15", kind: "gasto", amount: 65, description: "Mercado y frutas", categoryId: "comida", date: "2026-08-03", createdAt: ts(3, 11) },
  { id: "t16", kind: "gasto", amount: 44, description: "Cena con amigos", categoryId: "comida", date: "2026-08-04", createdAt: ts(4, 21) },
  { id: "t17", kind: "gasto", amount: 71, description: "Supermercado semanal", categoryId: "comida", date: "2026-08-07", createdAt: ts(7, 18) },
  { id: "t18", kind: "gasto", amount: 58, description: "Delivery del viernes", categoryId: "comida", date: "2026-08-07", createdAt: ts(7, 21) },
  { id: "t19", kind: "gasto", amount: 47, description: "Panadería y café", categoryId: "comida", date: "2026-08-08", createdAt: ts(8, 8) },
  { id: "t20", kind: "gasto", amount: 38, description: "Almuerzo de domingo", categoryId: "comida", date: "2026-08-09", createdAt: ts(9, 13) },

  { id: "t21", kind: "gasto", amount: 60, description: "Gasolina", categoryId: "transporte", date: "2026-08-02", createdAt: ts(2, 8) },
  { id: "t22", kind: "gasto", amount: 45, description: "Taxi al aeropuerto", categoryId: "transporte", date: "2026-08-03", createdAt: ts(3, 6) },
  { id: "t23", kind: "gasto", amount: 82, description: "Mantenimiento del auto", categoryId: "transporte", date: "2026-08-05", createdAt: ts(5, 15) },
  { id: "t24", kind: "gasto", amount: 35, description: "Estacionamiento mensual", categoryId: "transporte", date: "2026-08-06", createdAt: ts(6, 8) },
  { id: "t25", kind: "gasto", amount: 40, description: "Gasolina", categoryId: "transporte", date: "2026-08-09", createdAt: ts(9, 9) },

  { id: "t26", kind: "gasto", amount: 15, description: "Streaming de video", categoryId: "suscripciones", date: "2026-08-01", createdAt: ts(1, 7) },
  { id: "t27", kind: "gasto", amount: 12, description: "Música", categoryId: "suscripciones", date: "2026-08-02", createdAt: ts(2, 7) },
  { id: "t28", kind: "gasto", amount: 89, description: "Software de diseño", categoryId: "suscripciones", date: "2026-08-03", createdAt: ts(3, 7) },
  { id: "t29", kind: "gasto", amount: 129, description: "Herramientas de IA", categoryId: "suscripciones", date: "2026-08-05", createdAt: ts(5, 7) },
  { id: "t30", kind: "gasto", amount: 25, description: "Almacenamiento en la nube", categoryId: "suscripciones", date: "2026-08-08", createdAt: ts(8, 7) },
];

/* Cash flow of the seven previous periods; the current one is computed
   from the transactions so the sparkline's last point is never stale. */
const PAST_TREND = [310, 420, 380, 520, 460, 610, 540];

/* Copies keep the module data immutable: local UI edits must not leak
   back here and masquerade as persistence. */

export async function getTransactions(): Promise<Transaction[]> {
  return TRANSACTIONS.map((t) => ({ ...t }));
}

export async function getCategories(): Promise<Category[]> {
  return CATEGORIES.map((c) => ({ ...c }));
}

export async function getOverview(): Promise<FinanceOverview> {
  const income = TRANSACTIONS.filter((t) => t.kind === "ingreso").reduce((acc, t) => acc + t.amount, 0);
  const expenses = TRANSACTIONS.filter((t) => t.kind === "gasto").reduce((acc, t) => acc + t.amount, 0);

  /* Spend breakdown: expense categories only, largest first, `share`
     relative to the largest so the top bar is always full width. */
  const totals = CATEGORIES.filter((c) => c.kind === "gasto")
    .map((category) => ({
      category: { ...category },
      total: TRANSACTIONS.filter((t) => t.categoryId === category.id).reduce((acc, t) => acc + t.amount, 0),
    }))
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
    cashFlow: netFlow(TRANSACTIONS),
    savingsRate: savingsRate(income, expenses),
    byCategory,
    trend: [...PAST_TREND, netFlow(TRANSACTIONS)],
  };
}
