import type { ModelRequest } from "@/services/ai/types";
import {
  EXTRACTION_LIMITS,
  MEMORY_KINDS,
  type Memory,
  type MemoryKind,
  type MemoryOperation,
} from "./types";

/** Turning a conversation turn into durable memory.

    Kept pure and separate from the database and the provider so the part
    that is hard to get right -- the prompt and the parsing -- can be read
    and reasoned about on its own. */

/* Tuned against a fixed set of cases. The failure mode of a small model
   here is over-extraction -- it will happily record that a greeting
   happened -- and prose rules alone did not stop it. The negative
   examples below are what does. Change them only with the case set
   re-run: a prompt that looks tidier can be measurably worse. */
const SYSTEM_PROMPT = [
  "Extraes memoria duradera de una conversación entre un usuario y Novus, su asistente personal.",
  "",
  "REGLA PRINCIPAL: solo puedes guardar algo que EL USUARIO AFIRMÓ sobre sí mismo",
  "en este intercambio, con sus propias palabras. Si no puedes señalar la frase del",
  "usuario donde lo dice, no lo guardas. Nunca extraes de lo que dijo Novus.",
  "",
  "Tipos:",
  "- dato: un hecho estable sobre el usuario o su situación.",
  "- preferencia: cómo quiere que Novus trabaje o le hable.",
  "- decision: algo que el usuario decidió hacer.",
  "- meta: un objetivo que se propuso.",
  "",
  "NUNCA guardes:",
  "- Que hubo un saludo, una pregunta o una cortesía. Eso no es un hecho.",
  "- Cifras o conclusiones que dijo Novus. Esas ya están en los datos del usuario",
  "  y cambian solas; guardarlas crea una copia que se queda desactualizada.",
  "- Lo que ya está en la memoria existente, salvo que haya cambiado.",
  "- Datos efímeros: el clima, la hora, cómo se siente hoy.",
  "- Cualquier cosa que estés infiriendo. Si tienes que deducirla, no va.",
  "",
  "EJEMPLOS",
  "",
  'Usuario: "Hola, buenos días, ¿cómo estás?"',
  '-> {"operations": []}',
  "   Un saludo no es un hecho sobre el usuario.",
  "",
  'Usuario: "¿Cuánto llevo gastado en comida este mes?" / Novus: "Llevas $413."',
  '-> {"operations": []}',
  "   Es una consulta. La cifra la dijo Novus y cambia sola; no es memoria.",
  "",
  'Usuario: "Mi renta sube a $650 desde septiembre."',
  '-> {"operations": [{"action":"create","kind":"dato","content":"Su renta sube a $650 desde septiembre"}]}',
  "   El usuario afirmó un hecho estable sobre su situación.",
  "",
  'Memoria existente: [mem-1] (dato) Cobra freelance los días 15',
  'Usuario: "Ya no cobro los 15, cambié a los días 1 y 20."',
  '-> {"operations": [{"action":"update","id":"mem-1","kind":"dato","content":"Cobra freelance los días 1 y 20"}]}',
  "   El hecho cambió: se actualiza, no se duplica.",
  "",
  "Casi siempre la respuesta correcta es una lista vacía. Extraer de más es peor",
  "que extraer de menos: llena la memoria del usuario de ruido que luego tiene",
  "que limpiar a mano.",
  "",
  'Responde solo JSON: {"operations": [...]}',
  `Máximo ${EXTRACTION_LIMITS.maxOperations} operaciones. Cada content en español, en tercera persona, en una frase corta.`,
].join("\n");

/** Build the extraction request for one exchange. */
export function buildExtractionRequest(
  userMessage: string,
  assistantMessage: string,
  existing: Memory[],
): ModelRequest {
  const memoryList = existing.length
    ? existing
        .slice(0, EXTRACTION_LIMITS.maxContextMemories)
        .map((m) => `- [${m.id}] (${m.kind}) ${m.content}`)
        .join("\n")
    : "(vacía)";

  return {
    modelAlias: "nova-fast",
    messages: [
      {
        role: "user",
        content: [
          "MEMORIA EXISTENTE:",
          memoryList,
          "",
          "INTERCAMBIO NUEVO:",
          `Usuario: ${userMessage}`,
          // The assistant's reply is context for interpreting the user,
          // never a source of memory in itself.
          `Novus: ${assistantMessage}`,
        ].join("\n"),
      },
    ],
    systemPrompt: SYSTEM_PROMPT,
    // Near-deterministic: extraction is a judgement to be repeated
    // consistently, not a place for variety.
    temperature: 0.1,
    maxTokens: 600,
    responseFormat: "json",
    sensitivity: "internal",
    workflowType: "structured-extraction",
    stream: false,
  };
}

function isMemoryKind(value: unknown): value is MemoryKind {
  return typeof value === "string" && (MEMORY_KINDS as readonly string[]).includes(value);
}

/** Parse and sanitise the model's answer.

    Everything here treats the response as untrusted input: a model can
    return prose around the JSON, invent an id, exceed the limits, or
    return a shape that does not match. None of that may reach the
    database, and none of it is worth failing the chat over. */
export function parseExtraction(raw: string, existing: Memory[]): MemoryOperation[] {
  const json = extractJsonObject(raw);
  if (!json) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return [];
  }

  const operations = (parsed as { operations?: unknown }).operations;
  if (!Array.isArray(operations)) return [];

  const knownIds = new Set(existing.map((m) => m.id));
  const result: MemoryOperation[] = [];

  for (const candidate of operations) {
    if (result.length >= EXTRACTION_LIMITS.maxOperations) break;
    if (typeof candidate !== "object" || candidate === null) continue;

    const { action, kind, content, id } = candidate as Record<string, unknown>;

    if (!isMemoryKind(kind)) continue;
    if (typeof content !== "string") continue;

    const text = content.trim().slice(0, EXTRACTION_LIMITS.maxContentLength);
    if (!text) continue;

    if (action === "create") {
      result.push({ action: "create", kind, content: text });
      continue;
    }

    // An id the model invented would update nothing, or worse, something
    // it was never shown. Only ids sent in this request are accepted.
    if (action === "update" && typeof id === "string" && knownIds.has(id)) {
      result.push({ action: "update", id, kind, content: text });
    }
  }

  return result;
}

/** Pull the first balanced JSON object out of a response.

    `response_format: json` should make this unnecessary, but a model that
    ignores it and wraps the object in prose or a code fence would
    otherwise cost the whole extraction. */
function extractJsonObject(raw: string): string | null {
  const start = raw.indexOf("{");
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < raw.length; i += 1) {
    const char = raw[i];

    if (escaped) {
      escaped = false;
      continue;
    }
    if (char === "\\") {
      escaped = true;
      continue;
    }
    if (char === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return raw.slice(start, i + 1);
    }
  }

  return null;
}
