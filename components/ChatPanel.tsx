"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Emotion, GameState, PublicClue, PublicScenario, PublicSuspect } from "@/lib/types";
import Portrait, { restingEmotion } from "./Portrait";

const MOOD_LABEL: Record<Emotion, string> = {
  neutral: "Composed",
  nervous: "Rattled",
  angry: "Angry",
  defensive: "Guarded",
  sad: "Shaken",
  smug: "Smug",
  shocked: "Caught off guard",
};

function chipsFor(s: PublicSuspect, pub: PublicScenario, asked: Set<string>): string[] {
  const others = pub.suspects.filter((x) => x.id !== s.id);
  const other = others[(pub.suspects.indexOf(s) + 1) % others.length];
  return [
    `Where were you ${pub.alibiWindow}?`,
    "How did you know the victim?",
    "Did you see or hear anyone near the scene?",
    "Who do you think wanted him dead?",
    "Did you notice anything strange tonight?",
    `Tell me about ${other.name}.`,
    "What are you hiding from me?",
  ].filter((c) => !asked.has(c));
}

/** Reveals text character by character; calls onDone when finished. */
function Typewriter({ text, onDone }: { text: string; onDone: () => void }) {
  const [n, setN] = useState(0);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (n >= text.length) {
      done.current();
      return;
    }
    const t = setTimeout(() => setN((x) => Math.min(text.length, x + 2)), 22);
    return () => clearTimeout(t);
  }, [n, text]);
  return (
    <>
      {text.slice(0, n)}
      <span className="opacity-0">{text.slice(n)}</span>
    </>
  );
}

export default function ChatPanel({
  pub,
  state,
  suspect,
  clues,
  busy,
  notice,
  onAsk,
}: {
  pub: PublicScenario;
  state: GameState;
  suspect: PublicSuspect;
  clues: PublicClue[];
  busy: boolean;
  notice: string | null;
  onAsk: (question: string, clueId?: string) => void;
}) {
  const [text, setText] = useState("");
  const [clueId, setClueId] = useState("");
  const [typing, setTyping] = useState<number | null>(null); // index of the reply being typed out
  const scroller = useRef<HTMLDivElement>(null);
  const history = useMemo(() => state.history[suspect.id] ?? [], [state.history, suspect.id]);
  const left = state.questionsLeft[suspect.id] ?? 0;
  const jailed = state.jailed.includes(suspect.id);
  const stress = state.stress[suspect.id] ?? 0;
  const asked = useMemo(() => new Set(history.filter((t) => t.role === "detective").map((t) => t.text)), [history]);
  const chips = useMemo(() => chipsFor(suspect, pub, asked).slice(0, 5), [suspect, pub, asked]);
  const disabled = busy || left <= 0 || jailed;
  const presented = new Set(state.presented[suspect.id] ?? []);
  const lastReply = [...history].reverse().find((t) => t.role === "suspect");
  const emotion: Emotion = busy ? "defensive" : (lastReply?.emotion ?? restingEmotion(stress));

  // Type out only replies that arrive while this suspect is on screen (not saved history).
  const seen = useRef({ id: suspect.id, len: history.length });
  useEffect(() => {
    if (seen.current.id !== suspect.id) {
      seen.current = { id: suspect.id, len: history.length };
      setTyping(null);
      setClueId("");
      return;
    }
    if (history.length > seen.current.len && history.at(-1)?.role === "suspect") setTyping(history.length - 1);
    seen.current.len = history.length;
  }, [history, suspect.id]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [history.length, busy, typing]);

  const submit = () => {
    const clue = clues.find((c) => c.id === clueId);
    const q = text.trim() || (clue ? `Explain this. (${clue.name})` : "");
    if (!q || disabled) return;
    onAsk(q, clueId || undefined);
    setText("");
    setClueId("");
  };

  return (
    <section className="panel flex min-h-[32rem] flex-col overflow-hidden rounded-2xl lg:h-[calc(100vh-6.5rem)]">
      {/* Interrogation stage */}
      <header className="relative flex items-center gap-4 overflow-hidden border-b border-gold/10 p-4">
        <div className="absolute inset-0 opacity-40" style={{ background: `radial-gradient(ellipse at 15% 50%, ${suspect.accent}55, transparent 60%)` }} />
        <AnimatePresence mode="wait">
          <motion.div key={suspect.id} initial={{ opacity: 0, x: -20, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 20 }} transition={{ type: "spring", stiffness: 260, damping: 22 }} className="relative">
            <Portrait suspect={suspect} stress={stress} size={88} jailed={jailed} active emotion={emotion} talking={typing !== null} rounded="rounded-2xl" />
          </motion.div>
        </AnimatePresence>
        <div className="relative min-w-0 flex-1">
          <motion.h2 key={suspect.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="font-display text-gradient-gold truncate text-2xl font-bold">
            {suspect.name}
          </motion.h2>
          <p className="truncate text-sm text-cream-dim">{suspect.role}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="pill py-0.5 text-[11px]" title="Pressure rises when they lie, dodge, or get caught">
              Pressure
              <span className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <motion.span
                    key={i}
                    className="h-2 w-3 rounded-full"
                    initial={false}
                    animate={{ backgroundColor: i <= stress ? "#c42a37" : "rgba(239,230,210,0.1)", scale: i === stress ? [1, 1.4, 1] : 1 }}
                    transition={{ duration: 0.5 }}
                  />
                ))}
              </span>
            </span>
            {!jailed && (
              <span className="pill py-0.5 text-[11px]">
                <motion.b key={left} initial={{ scale: 1.6, color: "#e9cf7a" }} animate={{ scale: 1, color: "#efe6d2" }} className="text-sm">
                  {left}
                </motion.b>
                questions left
              </span>
            )}
            {!jailed && (
              <motion.span key={emotion} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="pill py-0.5 text-[11px] text-cream">
                {busy ? "Thinking it over…" : MOOD_LABEL[emotion]}
              </motion.span>
            )}
          </div>
        </div>
      </header>

      {/* Transcript */}
      <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto p-4">
        {history.length === 0 && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-type mx-auto max-w-md rounded-2xl border border-cream/5 bg-black/20 p-4 text-center text-sm italic leading-relaxed text-cream-dim">
            {suspect.story}
          </motion.p>
        )}
        {history.map((t, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className={t.role === "detective" ? "ml-10 flex justify-end" : "mr-6 flex items-end gap-2"}
          >
            {t.role === "detective" ? (
              <div className="max-w-full rounded-2xl rounded-br-md bg-gradient-to-br from-gold/20 to-gold/5 px-4 py-2.5 text-sm leading-relaxed text-cream ring-1 ring-gold/20">
                {t.text}
                {t.clueId && (
                  <div className="font-type mt-1.5 inline-flex items-center gap-1 rounded-full bg-black/30 px-2 py-0.5 text-[11px] text-gold-soft">
                    📎 shows {clues.find((c) => c.id === t.clueId)?.name ?? "evidence"}
                  </div>
                )}
              </div>
            ) : (
              <>
                <Portrait suspect={suspect} size={30} emotion={t.emotion} rounded="rounded-full" />
                <div
                  className={`max-w-full rounded-2xl rounded-bl-md px-4 py-2.5 text-[15px] leading-relaxed ring-1 ${
                    t.unlocked ? "bg-emerald-950/40 ring-emerald-400/40" : "bg-ink-3/90 ring-cream/5"
                  }`}
                >
                  {t.unlocked && (
                    <div className="font-type mb-1 text-[10px] uppercase tracking-[0.2em] text-emerald-300">🔓 Secret cracked</div>
                  )}
                  {t.action && <div className="font-type mb-1 text-xs italic text-cream-dim">*{t.action}*</div>}
                  <span className="font-display text-cream">
                    “{typing === i ? <Typewriter text={t.text} onDone={() => setTyping(null)} /> : t.text}”
                  </span>
                </div>
              </>
            )}
          </motion.div>
        ))}
        {busy && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mr-8 flex items-end gap-2">
            <Portrait suspect={suspect} size={30} emotion="defensive" rounded="rounded-full" />
            <div className="inline-flex gap-1.5 rounded-2xl rounded-bl-md bg-ink-3 px-4 py-3.5" aria-label={`${suspect.name} is thinking`}>
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="h-2 w-2 rounded-full bg-cream-dim"
                  animate={{ y: [0, -4, 0], opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </div>
          </motion.div>
        )}
        {notice && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-type rounded-xl border border-gold/30 bg-gold/5 p-2.5 text-xs text-gold-soft">
            {notice}
          </motion.p>
        )}
      </div>

      {/* Composer */}
      <div className="space-y-2.5 border-t border-gold/10 bg-black/10 p-3">
        {jailed ? (
          <p className="font-type text-sm text-cream-dim">{suspect.name} is in a cell downtown. No more questions.</p>
        ) : left <= 0 ? (
          <p className="font-type text-sm text-cream-dim">You&apos;ve used all your questions for {suspect.short} this round.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {chips.map((c, i) => (
              <motion.button
                key={c}
                className="chip"
                onClick={() => setText(c)}
                disabled={disabled}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                {c}
              </motion.button>
            ))}
          </div>
        )}

        {clues.length > 0 && !jailed && left > 0 && (
          <div>
            <div className="font-type mb-1 text-[10px] uppercase tracking-[0.2em] text-cream-dim">Confront with evidence</div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {clues.map((c) => {
                const on = clueId === c.id;
                return (
                  <motion.button
                    key={c.id}
                    onClick={() => setClueId(on ? "" : c.id)}
                    disabled={disabled}
                    whileTap={{ scale: 0.94 }}
                    title={c.text}
                    className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-left text-xs transition ${
                      on ? "border-gold bg-gold/20 text-cream shadow-[0_0_18px_-4px_rgba(212,173,58,0.7)]" : "border-cream/10 bg-cream/[0.03] text-cream-dim hover:border-gold/50 hover:text-cream"
                    }`}
                  >
                    📎 {c.name}
                    {presented.has(c.id) && <span className="ml-1 text-[10px] text-gold/70">· shown</span>}
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 300))}
            disabled={disabled}
            placeholder={disabled ? "" : clueId ? `Ask ${suspect.short} about the evidence… (or just send)` : `Ask ${suspect.short} something…`}
            className="field min-w-0 flex-1 px-4 py-2.5 text-sm"
          />
          <motion.button whileTap={{ scale: 0.92 }} className="btn btn-blood" disabled={disabled || (!text.trim() && !clueId)}>
            {clueId ? "Confront" : "Ask"} ↵
          </motion.button>
        </form>
      </div>
    </section>
  );
}
