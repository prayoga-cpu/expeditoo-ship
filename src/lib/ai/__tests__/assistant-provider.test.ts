/**
 * Which provider the request assistant calls (docs/specs/ai_provider_spec.md).
 * The module reads its keys at import, so each case imports it afresh.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

async function load(env: { OPENAI_API_KEY?: string; GROQ_API_KEY?: string }) {
  vi.resetModules();
  vi.stubEnv("OPENAI_API_KEY", env.OPENAI_API_KEY ?? "");
  vi.stubEnv("GROQ_API_KEY", env.GROQ_API_KEY ?? "");
  return import("../openai");
}

afterEach(() => vi.unstubAllEnvs());

describe("the request assistant's provider", () => {
  it("has no client when neither key is set", async () => {
    const ai = await load({});
    expect(ai.getAssistantClient()).toBeNull();
    expect(ai.getOpenAIClient()).toBeNull();
  });

  it("uses OpenAI and its models when only the OpenAI key is set", async () => {
    const ai = await load({ OPENAI_API_KEY: "sk-test" });
    expect(ai.getAssistantClient()).toBe(ai.getOpenAIClient());
    expect(ai.assistantModels()).toEqual({
      provider: "openai",
      model: "gpt-4o-mini",
      transcribeModel: "gpt-4o-mini-transcribe",
    });
  });

  it("uses Groq when its key is set, whatever the OpenAI key", async () => {
    const ai = await load({ GROQ_API_KEY: "gsk-test", OPENAI_API_KEY: "sk-test" });
    const client = ai.getAssistantClient();
    expect(client?.baseURL).toBe("https://api.groq.com/openai/v1");
    expect(client).not.toBe(ai.getOpenAIClient());
    // A model Groq lists for strict JSON schemas, and its Whisper.
    expect(ai.assistantModels()).toEqual({
      provider: "groq",
      model: "openai/gpt-oss-120b",
      transcribeModel: "whisper-large-v3-turbo",
    });
  });

  it("leaves the picture readers on OpenAI: Groq alone gives them no client", async () => {
    const ai = await load({ GROQ_API_KEY: "gsk-test" });
    expect(ai.getAssistantClient()).not.toBeNull();
    expect(ai.getOpenAIClient()).toBeNull();
    expect(ai.isOpenAIAvailable()).toBe(false);
  });
});
