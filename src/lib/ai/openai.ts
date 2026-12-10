/**
 * OpenAI Client Configuration
 * Uses GPT-4o-mini for cost-effective AI processing
 * 
 * Pricing:
 * - gpt-4o-mini: $0.15 / 1M input tokens, $0.60 / 1M output tokens
 */

import OpenAI from "openai";

const API_KEY = process.env.OPENAI_API_KEY || "";

// Initialize client - will be null if no API key.
// `dangerouslyAllowBrowser` is misleading here: this module only ever runs
// server-side (it reads a non-`NEXT_PUBLIC_` env var, so it couldn't work if
// bundled to the client anyway). Without the flag, the SDK refuses to
// construct at all under Vitest's jsdom environment, which fakes `window`.
const openai = API_KEY
  ? new OpenAI({ apiKey: API_KEY, dangerouslyAllowBrowser: true })
  : null;

/**
 * Check if OpenAI is available (API key configured)
 */
export function isOpenAIAvailable(): boolean {
    return !!openai;
}

/**
 * Get the OpenAI client
 */
export function getOpenAIClient(): OpenAI | null {
    return openai;
}

/**
 * Convert image URL to base64 data URL for OpenAI Vision
 */
export async function imageUrlToBase64DataUrl(url: string): Promise<string | null> {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            console.error("Failed to fetch image:", url);
            return null;
        }

        const arrayBuffer = await response.arrayBuffer();
        const base64 = Buffer.from(arrayBuffer).toString("base64");
        const contentType = response.headers.get("content-type") || "image/jpeg";

        return `data:${contentType};base64,${base64}`;
    } catch (error) {
        console.error("Error converting image to base64:", error);
        return null;
    }
}

// ========================================
// The request assistant's provider
// ========================================
/**
 * The `/create` assistant (reading a sentence, dictation) runs on Groq when
 * `GROQ_API_KEY` is set, and on OpenAI otherwise
 * (docs/specs/ai_provider_spec.md). Groq speaks the OpenAI wire format, so it
 * is the same SDK with another base URL: no second client library.
 *
 * Only the assistant moves. The staff-side readers (slip reading, the price
 * suggestion, image analysis) send pictures, and Groq serves no production
 * vision model, so they stay on `getOpenAIClient`.
 *
 * The models are pinned per provider, never read from the environment: the
 * reading uses a strict JSON schema, and on Groq only some models honour one.
 */
const GROQ_API_KEY = process.env.GROQ_API_KEY || "";
const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

const groq = GROQ_API_KEY
  ? new OpenAI({
      apiKey: GROQ_API_KEY,
      baseURL: GROQ_BASE_URL,
      dangerouslyAllowBrowser: true,
    })
  : null;

export interface AssistantModels {
  provider: "groq" | "openai";
  /** Reads the sentence into the strict `transport_request` schema. */
  model: string;
  /** Turns a recording into text. */
  transcribeModel: string;
}

const GROQ_MODELS: AssistantModels = {
  provider: "groq",
  model: "openai/gpt-oss-120b",
  transcribeModel: "whisper-large-v3-turbo",
};

const OPENAI_MODELS: AssistantModels = {
  provider: "openai",
  model: "gpt-4o-mini",
  transcribeModel: "gpt-4o-mini-transcribe",
};

/** The client the request assistant calls, or null when no key is set. */
export function getAssistantClient(): OpenAI | null {
  return groq ?? openai;
}

/** The models that go with `getAssistantClient`. */
export function assistantModels(): AssistantModels {
  return groq ? GROQ_MODELS : OPENAI_MODELS;
}

export { openai };
