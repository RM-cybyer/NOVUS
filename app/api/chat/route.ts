import { after } from "next/server";
import { z } from "zod";
import { AIService } from "@/services/ai";
import { AIProviderError, type ErrorCategory } from "@/services/ai/errors";
import { buildProviderConfig, isAIConfigured, loadAIConfig } from "@/lib/ai/config";
import type { ExecutionMetadata } from "@/services/ai/types";
import { buildChatRequest } from "@/lib/chat/prompt";
import { buildUserContext } from "@/lib/context/user-context";
import { appendMessage, ensureConversation } from "@/lib/chat/repository";
import { rememberExchange } from "@/lib/memory/engine";
import { createClient, getUser } from "@/lib/supabase/server";

/** Node runtime: the NIM adapter uses fetch streaming and a timeout that
    both behave predictably here. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** A reasoning model with a 4k thinking budget regularly runs past the
    default serverless limit, which would cut the stream mid-answer in
    production while working fine locally. 60s is the ceiling on Vercel's
    Hobby plan and safe on the paid ones. */
export const maxDuration = 60;

const RequestBody = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(16_000),
      }),
    )
    .min(1)
    .max(50),
  /** Absent on the first turn: the route creates the conversation and
      returns its id in the done frame. */
  conversationId: z.string().uuid().optional(),
});

/** Provider failures map to the status that best describes the cause, so
    the client can tell "you have no key" from "the provider is down". */
const STATUS_BY_CATEGORY: Record<ErrorCategory, number> = {
  auth: 502,
  "rate-limit": 429,
  timeout: 504,
  validation: 400,
  "content-policy": 422,
  "provider-unavailable": 502,
  network: 502,
  "policy-block": 403,
  unknown: 500,
};

/** User-facing copy. Provider messages can carry request details, so they
    are logged server-side and never returned verbatim. */
const MESSAGE_BY_CATEGORY: Record<ErrorCategory, string> = {
  auth: "Novus no pudo autenticarse con el proveedor de IA.",
  "rate-limit": "Demasiadas solicitudes seguidas. Espera unos segundos.",
  timeout: "El modelo tardo demasiado en responder.",
  validation: "La solicitud no es valida.",
  "content-policy": "El contenido fue bloqueado por politica del proveedor.",
  "provider-unavailable": "El proveedor de IA no esta disponible ahora mismo.",
  network: "No se pudo conectar con el proveedor de IA.",
  "policy-block": "Ningun modelo disponible cumple la politica de esta solicitud.",
  unknown: "Ocurrio un error inesperado.",
};

function sseFrame(payload: unknown): string {
  return `data: ${JSON.stringify(payload)}\n\n`;
}

function errorResponse(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request): Promise<Response> {
  // Checked here as well as in the middleware. This route spends money on
  // every call, so it does not delegate its only spending control to a
  // layer that a routing or deployment change could bypass.
  const user = await getUser();
  if (!user) {
    return errorResponse(401, "Necesitas iniciar sesión para hablar con Novus.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "El cuerpo de la solicitud no es JSON valido.");
  }

  const parsed = RequestBody.safeParse(body);
  if (!parsed.success) {
    return errorResponse(400, "La conversacion enviada no tiene el formato esperado.");
  }

  let config;
  try {
    config = loadAIConfig();
  } catch (error) {
    console.error("[api/chat] invalid AI configuration", error);
    return errorResponse(500, "La configuracion de IA del servidor no es valida.");
  }

  if (!isAIConfigured(config)) {
    return errorResponse(
      503,
      "Falta la API key del proveedor de IA. Define NOVUS_AI_NIM_API_KEY en el entorno del servidor.",
    );
  }

  // Real data for the signed-in user, gated by their privacy settings.
  // Row level security scopes every query, so this can only ever assemble
  // the caller's own context.
  const context = await buildUserContext();
  const modelRequest = buildChatRequest(parsed.data.messages, context);

  const ai = new AIService({ providerConfig: { nim: buildProviderConfig("nim", config) } });

  // Routing runs before the stream opens so a policy block or an unknown
  // alias returns a real status code instead of a 200 with an error frame.
  try {
    ai.route(modelRequest);
  } catch (error) {
    const normalized =
      error instanceof AIProviderError
        ? error
        : new AIProviderError({
            category: "unknown",
            message: (error as Error).message,
            providerId: "router",
            retryable: false,
          });
    console.error("[api/chat] routing failed", normalized.toJSON());
    return errorResponse(
      STATUS_BY_CATEGORY[normalized.category],
      MESSAGE_BY_CATEGORY[normalized.category],
    );
  }

  // The user's turn is stored before the model runs. If generation fails
  // the question survives, which is what lets the user retry instead of
  // retyping.
  const supabase = await createClient();
  const latestTurn = parsed.data.messages[parsed.data.messages.length - 1];
  const conversationId = await ensureConversation(
    supabase,
    user.id,
    parsed.data.conversationId,
    latestTurn?.content ?? "",
  );

  if (conversationId && latestTurn?.role === "user") {
    await appendMessage(supabase, {
      conversationId,
      userId: user.id,
      role: "user",
      content: latestTurn.content,
    });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let answer = "";
      let reasoning = "";
      let finalMetadata: ExecutionMetadata | undefined;

      try {
        for await (const chunk of ai.stream(modelRequest, { signal: request.signal })) {
          // Reasoning is streamed so the UI can show the model thinking
          // instead of a silent gap, but it never joins the answer text.
          if (chunk.reasoningDelta) {
            reasoning += chunk.reasoningDelta;
            controller.enqueue(
              encoder.encode(sseFrame({ type: "reasoning", delta: chunk.reasoningDelta })),
            );
          }
          if (chunk.delta) {
            answer += chunk.delta;
            controller.enqueue(encoder.encode(sseFrame({ type: "delta", delta: chunk.delta })));
          }
          if (chunk.done) {
            finalMetadata = chunk.metadata;
            controller.enqueue(
              encoder.encode(
                sseFrame({ type: "done", metadata: chunk.metadata, conversationId }),
              ),
            );
          }
        }
      } catch (error) {
        // The stream already returned 200, so failures mid-flight can only
        // be reported as a frame the client turns back into an error.
        const normalized =
          error instanceof AIProviderError
            ? error
            : new AIProviderError({
                category: "unknown",
                message: (error as Error).message,
                providerId: "nim",
                retryable: false,
              });
        console.error("[api/chat] stream failed", normalized.toJSON());
        controller.enqueue(
          encoder.encode(
            sseFrame({ type: "error", error: MESSAGE_BY_CATEGORY[normalized.category] }),
          ),
        );
      } finally {
        // Written after the stream, because only now is the full answer
        // known. A partial answer is still worth keeping: the user saw it,
        // so it must survive a reload.
        let assistantMessageId: string | null = null;

        if (conversationId && answer.trim()) {
          assistantMessageId = await appendMessage(supabase, {
            conversationId,
            userId: user.id,
            role: "assistant",
            content: answer,
            reasoning: reasoning || null,
            metadata: finalMetadata
              ? {
                  alias: finalMetadata.alias,
                  modelId: finalMetadata.modelId,
                  providerId: finalMetadata.providerId,
                  latencyMs: finalMetadata.latencyMs,
                  tokens: finalMetadata.tokens,
                  costUsd: finalMetadata.costUsd,
                  finishReason: finalMetadata.finishReason,
                  requestId: finalMetadata.requestId,
                }
              : null,
          });
        }

        // The user has their answer; close before doing anything else so
        // the connection is not held open by work they are not waiting on.
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();

        // Extraction is scheduled with after() rather than awaited here.
        // A serverless host is free to freeze the function once the
        // response finishes, so awaiting it after the close worked in
        // development and would have silently stopped learning anything
        // in production. after() keeps the invocation alive for it.
        //
        // It can only ever add memory, never change the answer, and it
        // swallows its own failures, so nothing here reaches the user.
        if (conversationId && answer.trim() && latestTurn?.role === "user") {
          after(
            rememberExchange(supabase, user.id, {
              userMessage: latestTurn.content,
              assistantMessage: answer,
              sourceMessageId: assistantMessageId,
            }),
          );
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
