import type { SupabaseClient } from "@supabase/supabase-js";
import { AIService } from "@/services/ai";
import { buildProviderConfig, loadAIConfig } from "@/lib/ai/config";
import type { Database } from "@/lib/supabase/database.types";
import { buildExtractionRequest, parseExtraction } from "./extraction";
import { applyOperations, listMemories } from "./repository";

/** The Memory Engine.

    Runs after an exchange completes: reads what is already remembered,
    asks a small model what is new, and applies the result.

    Two rules govern everything here.

    It never breaks the chat. Extraction is a background improvement, not
    part of answering. Any failure is logged and swallowed -- a user who
    got a good answer should never see an error because remembering it
    went wrong.

    It never blocks the response. The caller invokes this after the stream
    has closed, so the cost of a second model call is not added to the
    latency the user feels. */

export interface ExtractionOutcome {
  applied: number;
  skipped: boolean;
  reason?: string;
}

export async function rememberExchange(
  supabase: SupabaseClient<Database>,
  userId: string,
  exchange: {
    userMessage: string;
    assistantMessage: string;
    /** The assistant message row, so a memory can point at what produced it. */
    sourceMessageId: string | null;
  },
): Promise<ExtractionOutcome> {
  // Nothing to learn from an empty or trivial exchange, and calling a
  // model to confirm that would be pure waste.
  if (exchange.userMessage.trim().length < 12) {
    return { applied: 0, skipped: true, reason: "turn too short" };
  }

  try {
    const config = loadAIConfig();
    const existing = await listMemories(supabase);

    const ai = new AIService({ providerConfig: { nim: buildProviderConfig("nim", config) } });
    const response = await ai.invoke(
      buildExtractionRequest(exchange.userMessage, exchange.assistantMessage, existing),
    );

    const operations = parseExtraction(response.content, existing);
    if (operations.length === 0) {
      return { applied: 0, skipped: false, reason: "nothing durable" };
    }

    const applied = await applyOperations(
      supabase,
      userId,
      operations,
      exchange.sourceMessageId,
    );

    return { applied, skipped: false };
  } catch (error) {
    console.error("[memory] extraction failed", error);
    return { applied: 0, skipped: true, reason: (error as Error).message };
  }
}
