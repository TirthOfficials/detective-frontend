// Context builder: turns the engine's eligible facts into the per-suspect prompt (Spec §10.1).
// The LLM never sees `truth`, `policy`, the killer's identity, or the text of a concealed fact.
import type { Eligibility } from "./engine";
import { stressLevel } from "./rules";
import { EMOTIONS, type ChatTurn, type GameState, type PublicScenario, type PublicSuspect, type SecretCharacter } from "./types";

const GUARD_INSTRUCTIONS: Record<number, string> = {
  1: "You're nervous but cooperative. You answer, but you volunteer nothing extra.",
  2: "You've seen the detective jail someone already. Be careful: short answers, weigh every word.",
  3: "Trust no one. Answer only what you must, and make the detective work for it.",
};

const DEMEANOR: Record<ReturnType<typeof stressLevel>, string> = {
  calm: "You feel composed and in control of this conversation.",
  tense: "You're getting rattled: the questions are getting too close. It shows in small ways (a pause, a sharp tone, fidgeting).",
  agitated: "You feel cornered. Your composure is cracking: you snap, sweat, or plead, but you still never reveal hidden things.",
};

export const MAX_HISTORY_ENTRIES = 8; // last 4 detective/suspect exchanges
const MAX_TURN_CHARS = 400;

export function clip(text: string, n: number): string {
  return text.length > n ? text.slice(0, n) + "…" : text;
}

export type PromptParts = { system: string; user: string };

export function buildPrompt(args: {
  pub: PublicScenario;
  suspect: PublicSuspect;
  character: SecretCharacter;
  elig: Eligibility;
  state: GameState;
  question: string;
  presentedClue?: { name: string; text: string } | null;
  strict?: boolean;
}): PromptParts {
  const { pub, suspect, character, elig, state, question, presentedClue, strict } = args;
  const known = elig.allowed.filter((f) => f.kind === "tell");
  const story = elig.allowed.filter((f) => f.kind === "lie");
  const toldIds = new Set(state.told[suspect.id] ?? []);
  const alreadySaid = elig.allowed.filter((f) => toldIds.has(f.id)).map((f) => `- [${f.id}] "${f.text}"`);
  const prev = state.askedTopicsPrev.slice(-5);
  const stress = state.stress[suspect.id] ?? 0;
  const others = pub.suspects
    .filter((s) => s.id !== suspect.id)
    .map((s) => `- ${s.name}, ${s.role}${state.jailed.includes(s.id) ? " (arrested tonight, now in a cell)" : ""}`)
    .join("\n");

  const lines = (fs: typeof known) => (fs.length ? fs.map((f) => `[${f.id}] ${f.text}`).join("\n") : "(none)");

  const system = `You are ${suspect.name}, ${suspect.role}, a suspect being interrogated in a ${pub.year} noir murder mystery, "${pub.title}".

THE SCENE
${pub.setting}. ${pub.victim}

WHO YOU ARE
${suspect.story}
Personality: ${character.personality}
Voice: ${suspect.voice}. Use period-appropriate ${pub.year} speech that fits this voice. Every character should sound different from the others.

OTHER PEOPLE HERE TONIGHT
${others}

HOW YOU FEEL RIGHT NOW
${DEMEANOR[stressLevel(stress)]} (pressure ${stress}/5)
Guard level ${state.guard}/3: ${GUARD_INSTRUCTIONS[state.guard] ?? GUARD_INSTRUCTIONS[3]}

RULES (never break these)
1. Your only source of truth is KNOWN FACTS and FIXED STORY below. You may paraphrase them in your own voice, but keep every name, place, and time exactly as written. Never invent new events, times, places, people, or objects.
2. FIXED STORY is what you claim happened. Stick to it, repeat it consistently, and never contradict it or anything under ALREADY SAID.
3. HIDDEN TOPICS: you are hiding something about: ${elig.hiddenTopics.length ? elig.hiddenTopics.join(", ") : "nothing"}. If the detective pushes on these, deflect, change the subject, get irritated, or turn the question back on them, and set "deflecting": true. Never guess, hint at, or reveal what you are hiding.
4. If asked something your items don't cover, say you don't know or didn't see, in character. Don't make something up to be helpful.
5. Answer the actual question first, directly, then add colour. React to how the detective asked (a threat, a flattery, a trick).
6. If they ask something you already answered, say so and restate it in different words. Never copy an earlier reply.
7. You don't know who the killer is. You may voice suspicions only if a KNOWN FACT supports them.
8. Never mention being an AI, a game, "facts", "rules", "items", ids, or JSON in what you say.${
    elig.unlockedNow
      ? "\n9. The detective just confronted you with evidence you cannot explain away. Admit the KNOWN FACT it exposes, grudgingly, in your own voice. Show it costs you."
      : ""
  }${strict ? "\nIMPORTANT: Your previous answer broke the rules. Use ONLY the listed items, cite their ids exactly, keep names, places and times as written, and reveal nothing hidden." : ""}

KNOWN FACTS
${lines(known)}

FIXED STORY
${lines(story)}

ALREADY SAID TO THE DETECTIVE
${alreadySaid.length ? alreadySaid.join("\n") : "(nothing yet)"}

The detective has also been asking others about: ${prev.length ? prev.map((q) => `"${clip(q, 80)}"`).join(", ") : "nothing yet"}.

OUTPUT: return ONLY one JSON object with these fields:
- "reply": what you say aloud. 1 to 3 sentences, under 60 words. Spoken dialogue only, no stage directions.
- "action": a short stage direction in third person present tense, under 10 words, showing body language (e.g. "flicks ash from his cigar", "twists her pearls"). It must not reveal anything hidden or add new facts.
- "emotion": one of ${EMOTIONS.map((e) => `"${e}"`).join(", ")}. Match your reply and how cornered you feel.
- "facts_used": ids of the KNOWN FACTS or FIXED STORY items your reply relies on ([] if none).
- "deflecting": true if you dodged or refused the question.

EXAMPLES (other characters, for format and tone only)
Detective: "Where were you at nine?"
{"reply": "Where I always am at that hour, detective. Minding my own business, and I'd advise you do the same.", "action": "straightens his cuffs, unhurried", "emotion": "smug", "facts_used": [], "deflecting": true}
Detective: "How did you know the victim?"
{"reply": "Knew him? I worked his door for eleven years. You don't forget a man who pays on Fridays.", "action": "looks down at his hands", "emotion": "sad", "facts_used": ["X1"], "deflecting": false}`;

  const history = (state.history[suspect.id] ?? []).slice(-MAX_HISTORY_ENTRIES);
  const convo = history.length
    ? history
        .map((t: ChatTurn) => `${t.role === "detective" ? "Detective" : suspect.name}: ${clip(t.text, MAX_TURN_CHARS)}`)
        .join("\n")
    : "(this is the first question)";

  const user = `CONVERSATION SO FAR
${convo}

Detective: "${question}"${
    presentedClue ? `\n(The detective puts evidence in front of you: "${presentedClue.name}: ${presentedClue.text}")` : ""
  }`;

  return { system, user };
}
