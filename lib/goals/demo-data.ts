import type { Goal } from "./types";

/** Local, deterministic snapshot provider.
    INTEGRATION SEAM: replace the body with the real data layer
    (Supabase + runtime engines) keeping the same signature. */

/* Seeded records. "Capital Finexy" and "Fondo de emergencia" mirror the
   goals the dashboard already shows so the chat's answers stay coherent.
   The emergency fund's deadline is near-past on purpose: `isGoalAtRisk`
   only flags active goals whose deadline passed or is within 30 days
   with progress under 75%. */
const GOALS: Goal[] = [
  {
    id: "capital-finexy",
    name: "Capital Finexy",
    description:
      "Capital semilla para lanzar Finexy con seis meses de margen de operación sin depender de ingresos nuevos.",
    target: 5000,
    current: 2780,
    unit: "moneda",
    deadline: "2026-12-31",
    priority: "alta",
    status: "activa",
    createdAt: Date.UTC(2026, 1, 10),
    updatedAt: Date.UTC(2026, 7, 2),
  },
  {
    id: "fondo-emergencia",
    name: "Fondo de emergencia",
    description:
      "Colchón para cubrir tres meses de gastos fijos ante cualquier imprevisto de salud o de trabajo.",
    target: 3000,
    current: 400,
    unit: "moneda",
    deadline: "2026-08-31",
    priority: "alta",
    status: "activa",
    createdAt: Date.UTC(2026, 0, 5),
    updatedAt: Date.UTC(2026, 5, 25),
  },
  {
    id: "leer-doce-libros",
    name: "Leer 12 libros este año",
    description:
      "Un libro al mes, alternando negocio y ficción, para recuperar el hábito de lectura profunda.",
    target: 12,
    current: 5,
    unit: "cantidad",
    deadline: "2026-12-31",
    priority: "media",
    status: "pausada",
    createdAt: Date.UTC(2026, 0, 2),
    updatedAt: Date.UTC(2026, 6, 14),
  },
  {
    id: "laptop-estudio",
    name: "Laptop nueva para el estudio",
    description:
      "Reemplazar el equipo actual antes de que falle en medio de un proyecto. Se juntó de más por el bono de mayo.",
    target: 1500,
    current: 1620,
    unit: "moneda",
    deadline: "2026-06-30",
    priority: "media",
    status: "completada",
    createdAt: Date.UTC(2026, 2, 1),
    updatedAt: Date.UTC(2026, 5, 10),
  },
  {
    id: "curso-ingles",
    name: "Curso de inglés B2",
    description:
      "Cuarenta lecciones del curso en línea. Archivada al priorizar el lanzamiento de Finexy este semestre.",
    target: 40,
    current: 18,
    unit: "cantidad",
    deadline: "2026-05-31",
    priority: "baja",
    status: "archivada",
    createdAt: Date.UTC(2025, 10, 20),
    updatedAt: Date.UTC(2026, 4, 30),
  },
  {
    id: "colchon-inversion",
    name: "Colchón de inversión",
    description:
      "Capital paciente para oportunidades de inversión de largo plazo. Sin fecha: crece cuando sobra flujo.",
    target: 10000,
    current: 3200,
    unit: "moneda",
    deadline: null,
    priority: "baja",
    status: "activa",
    createdAt: Date.UTC(2025, 8, 15),
    updatedAt: Date.UTC(2026, 6, 28),
  },
];

/* Copies keep the module data immutable: local UI edits must not leak
   back here and masquerade as persistence. */

export async function getGoals(): Promise<Goal[]> {
  return GOALS.map((goal) => ({ ...goal }));
}

export async function getGoal(id: string): Promise<Goal | null> {
  const goal = GOALS.find((g) => g.id === id);
  return goal ? { ...goal } : null;
}
