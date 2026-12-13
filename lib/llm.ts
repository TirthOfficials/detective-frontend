// LLM layer: one Claude Haiku call per question. SERVER ONLY.
import Anthropic from "@anthropic-ai/sdk";
import type { Eligibility } from "./engine";
import type { PromptParts } from "./context";
import { EMOTIONS, type Emotion } from "./types";

export const MODEL = "claude-haiku-5-5";
export const MAX_TOKENS = 400;

export function isMock(): boolean {
  return process.env.MOCK_LLM === "1" || !process.env.ANTHROPIC_API_KEY;
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  client ??= new Anthropic({ maxRetries: 1, timeout: 20_000 });
  return client;
}

const OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    action: { type: "string" },
    emotion: { type: "string", enum: [...EMOTIONS] },
    facts_used: { type: "array", items: { type: "string" } },
    deflecting: { type: "boolean" },
  },
  required: ["reply", "action", "emotion", "facts_used", "deflecting"],
  additionalProperties: false,
};

export type LLMResult = { raw: string; inputTokens: number; outputTokens: number };

export async function callSuspect(prompt: PromptParts): Promise<LLMResult> {
  const res = await getClient().messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    thinking: { type: "disabled" }, // short in-character lines; no reasoning tokens to pay for
    // "medium" (Haiku 5.5's default) gives noticeably richer, more in-voice dialogue than "low".
    output_config: { effort: "medium", format: { type: "json_schema", schema: OUTPUT_SCHEMA } },
    system: prompt.system,
    messages: [{ role: "user", content: prompt.user }],
  });
  let raw = "";
  for (const block of res.content) if (block.type === "text") raw += block.text;
  if (res.stop_reason === "refusal") raw = "";
  return { raw, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
}

/** Rough pessimistic token estimate (≈3.5 chars/token) for the pre-call budget check. */
export function estimateTokens(prompt: PromptParts): number {
  return Math.ceil((prompt.system.length + prompt.user.length) / 3.5);
}

/**
 * MOCK_LLM mode: a deterministic reply built from eligible facts (zero API cost).
 * Picks a fact whose topics match the question; deflects on hidden topics.
 */
export function mockReply(elig: Eligibility, topics: string[], deflection: string): string {
  const out = (reply: string, facts: string[], deflecting: boolean, emotion: Emotion, action: string) =>
    JSON.stringify({ reply, action, emotion, facts_used: facts, deflecting });
  const unlocked = elig.allowed.find((f) => f.unlocked);
  if (elig.unlockedNow && unlocked) return out(unlocked.text, [unlocked.id], false, "shocked", "goes pale, then looks away");
  const match =
    elig.allowed.find((f) => f.topics.some((t) => topics.includes(t)) && f.kind === "lie") ??
    elig.allowed.find((f) => f.topics.some((t) => topics.includes(t)));
  if (match) return out(match.text, [match.id], false, match.kind === "lie" ? "smug" : "neutral", match.kind === "lie" ? "holds your gaze a beat too long" : "");
  if (topics.some((t) => elig.hiddenTopics.includes(t)) || topics.length === 0) {
    return out(deflection, [], true, "defensive", "folds arms");
  }
  const first = elig.allowed.find((f) => f.kind === "tell");
  return first ? out(first.text, [first.id], false, "neutral", "") : out(deflection, [], true, "defensive", "folds arms");
}
