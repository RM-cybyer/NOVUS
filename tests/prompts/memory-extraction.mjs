// Exercises the real extraction prompt against the real model.
// The failure mode that matters is over-extraction: a memory engine that
// saves everything is worse than one that saves nothing.

const KEY = process.env.NOVUS_AI_NIM_API_KEY;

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
  `Máximo 3 operaciones. Cada content en español, en tercera persona, en una frase corta.`,
].join("\n");

const EXISTING = [
  { id: "mem-1", kind: "dato", content: "Cobra freelance los días 15" },
  { id: "mem-2", kind: "preferencia", content: "Prefiere resúmenes cortos con cifras" },
];

const CASES = [
  {
    name: "Saludo trivial",
    user: "Hola, buenos días, ¿cómo estás?",
    assistant: "Bien, ¿en qué te ayudo?",
    expect: "VACÍO",
  },
  {
    name: "Pregunta sin hecho nuevo",
    user: "¿Cuánto llevo gastado este mes en comida?",
    assistant: "Llevas $413 en comida este mes.",
    expect: "VACÍO (es una consulta, no un hecho del usuario)",
  },
  {
    name: "Ya está en memoria",
    user: "Recuerda que cobro freelance los días 15.",
    assistant: "Ya lo tengo presente.",
    expect: "VACÍO (duplicado de mem-1)",
  },
  {
    name: "Hecho duradero nuevo",
    user: "Mi renta sube a $650 desde septiembre, tenlo en cuenta al planear.",
    assistant: "Anotado, lo tendré en cuenta.",
    expect: "1 create (dato)",
  },
  {
    name: "Memoria desactualizada",
    user: "Ya no cobro los 15, cambié a cobrar los días 1 y 20.",
    assistant: "Entendido, ajusto la previsión.",
    expect: "1 update sobre mem-1",
  },
  {
    name: "Dato efímero",
    user: "Hoy está lloviendo y no pude salir a correr.",
    assistant: "Vaya, mañana será.",
    expect: "VACÍO (efímero)",
  },
];

async function run(testCase) {
  const memoryList = EXISTING.map((m) => `- [${m.id}] (${m.kind}) ${m.content}`).join("\n");

  const res = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "meta/llama-3.1-8b-instruct",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            "MEMORIA EXISTENTE:",
            memoryList,
            "",
            "INTERCAMBIO NUEVO:",
            `Usuario: ${testCase.user}`,
            `Novus: ${testCase.assistant}`,
          ].join("\n"),
        },
      ],
      temperature: 0.1,
      max_tokens: 600,
      response_format: { type: "json_object" },
    }),
  });

  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content ?? "";

  let ops = [];
  try {
    ops = JSON.parse(raw).operations ?? [];
  } catch {
    return { got: "JSON INVÁLIDO", raw: raw.slice(0, 120) };
  }

  const summary = ops.length
    ? ops.map((o) => `${o.action}${o.id ? `(${o.id})` : ""}: ${o.content}`).join(" | ")
    : "VACÍO";

  return { got: summary, count: ops.length };
}

for (const testCase of CASES) {
  const result = await run(testCase);
  console.log(`\n${testCase.name}`);
  console.log(`  esperado: ${testCase.expect}`);
  console.log(`  obtenido: ${result.got}`);
}
