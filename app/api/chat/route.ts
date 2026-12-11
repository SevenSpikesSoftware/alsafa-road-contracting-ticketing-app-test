import { NextResponse } from "next/server";
import {
  convertToModelMessages,
  smoothStream,
  stepCountIs,
  streamText,
  type LanguageModel,
  type UIMessage,
} from "ai";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAI } from "@ai-sdk/openai";
import { getAuthContext, unauthorized } from "../../libs/authMiddleware";
import { SYSTEM_PROMPT, sessionContext } from "../../libs/prompt";
import { createChatTools } from "../../libs/chatTools";

// Allow up to 30 s for a streamed reply (Vercel serverless limit).
export const maxDuration = 30;

const MAX_MESSAGES = 20; // Conversation turns sent to the model.
const MAX_MESSAGE_CHARS = 2000;

/**
 * Groq if GROQ_API_KEY is set, otherwise OpenAI if OPENAI_API_KEY is set.
 * AI_MODEL overrides the default model of the chosen provider.
 *
 * Groq's default is openai/gpt-oss-120b: Groq retired its Llama 3.x chat
 * models, and gpt-oss handles tool calls well. It is a reasoning model, so
 * reasoning is kept low (fast replies) and hidden from the chat.
 */
function pickModel(): { model: LanguageModel; providerOptions?: Record<string, any> } | null {
  if (process.env.GROQ_API_KEY) {
    const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });
    const modelId = process.env.AI_MODEL || "openai/gpt-oss-120b";
    return {
      model: groq(modelId),
      providerOptions: modelId.startsWith("openai/gpt-oss")
        ? { groq: { reasoningEffort: "low", reasoningFormat: "hidden" } }
        : undefined,
    };
  }
  if (process.env.OPENAI_API_KEY) {
    const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
    return { model: openai(process.env.AI_MODEL || "gpt-4o-mini") };
  }
  return null;
}

function textLength(message: UIMessage) {
  return message.parts.reduce(
    (sum, part) => sum + (part.type === "text" ? part.text.length : 0),
    0
  );
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return unauthorized();

  const picked = pickModel();
  if (!picked) {
    return NextResponse.json(
      {
        message:
          "The IT Bot isn't set up yet. Add GROQ_API_KEY or OPENAI_API_KEY to .env.local and restart the server.",
      },
      { status: 503 }
    );
  }

  const { messages }: { messages?: UIMessage[] } = await req.json();

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ message: "No message to answer" }, { status: 400 });
  }

  const last = messages[messages.length - 1];
  if (last.role === "user" && textLength(last) > MAX_MESSAGE_CHARS) {
    return NextResponse.json(
      { message: `Please keep messages under ${MAX_MESSAGE_CHARS} characters.` },
      { status: 400 }
    );
  }

  const tools = createChatTools(auth.supabase, auth.user._id);

  const result = streamText({
    model: picked.model,
    providerOptions: picked.providerOptions,
    instructions: SYSTEM_PROMPT + sessionContext(auth.user),
    messages: await convertToModelMessages(messages.slice(-MAX_MESSAGES), {
      tools,
      ignoreIncompleteToolCalls: true,
    }),
    tools,
    stopWhen: stepCountIs(5),
    maxOutputTokens: 900,
    temperature: 0.6,
    experimental_transform: smoothStream(),
    abortSignal: req.signal,
  });

  return result.toUIMessageStreamResponse({
    onError: (error) => {
      console.error("IT Bot error:", error);
      return "I hit a snag reaching the AI service. Try again in a moment.";
    },
  });
}
