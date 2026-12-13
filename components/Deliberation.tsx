"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { EVIDENCE_BONUS, MAX_EVIDENCE } from "@/lib/rules";
import type { GameState, PublicClue, PublicScenario, PublicSuspect } from "@/lib/types";
import Portrait from "./Portrait";

export default function Deliberation({
  pub,
  state,
  clues,
  busy,
  onBack,
  onAccuse,
}: {
  pub: PublicScenario;
  state: GameState;
  clues: PublicClue[];
  busy: boolean;
  onBack: () => void;
  onAccuse: (id: string, evidence: string[]) => void;
}) {
  const [confirm, setConfirm] = useState<PublicSuspect | null>(null);
  const [evidence, setEvidence] = useState<string[]>([]);
  const first = (id: string) => pub.suspects.find((s) => s.id === id)?.short ?? id;

  const toggle = (id: string) =>
    setEvidence((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : xs.length >= MAX_EVIDENCE ? xs : [...xs, id]));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-type text-sm text-cream-dim">
            Round {state.round} · {pub.title}
          </p>
          <h1 className="font-display text-gradient-gold text-4xl font-black sm:text-5xl">Who did it?</h1>
          <p className="mt-1 text-sm text-cream-dim">Review what you know. Pick a suspect, lay out your evidence, and make the arrest.</p>
        </div>
        <button className="btn btn-ghost" onClick={onBack}>
          ‹ Back to the investigation
        </button>
      </motion.div>

      {state.contradictions.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="paper mb-6 rounded-2xl p-5">
          <h2 className="font-display mb-2 text-lg font-bold text-blood">Contradictions</h2>
          <ul className="font-type space-y-1 text-sm">
            {state.contradictions.map((c) => (
              <li key={c.id}>
                ⚠ {c.a.label} <span className="opacity-60">vs.</span> {c.b.label}
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {pub.suspects.map((s, i) => {
          const jailed = state.jailed.includes(s.id);
          const claims = state.claims.filter((c) => c.subject === s.id || c.source === `suspect:${s.id}`);
          const contra = state.contradictions.filter((c) => c.a.subject === s.id || c.b.subject === s.id);
          const quotes = (state.history[s.id] ?? []).filter((t) => t.role === "suspect").slice(-2);
          const stress = state.stress[s.id] ?? 0;
          return (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: jailed ? 0.5 : 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              whileHover={jailed ? {} : { y: -4 }}
              className={`panel panel-hover flex flex-col gap-3 rounded-2xl p-4 ${contra.length ? "!border-blood-bright/50" : ""}`}
            >
              <div className="flex gap-3">
                <Portrait suspect={s} stress={stress} size={72} jailed={jailed} />
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl text-gold-soft">{s.name}</h3>
                  <p className="text-xs text-cream-dim">{s.role}</p>
                  <div className="mt-2 flex items-center gap-2" title="Pressure (stress)">
                    <span className="font-type text-[10px] uppercase tracking-widest text-cream-dim">Pressure</span>
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((k) => (
                        <span key={k} className={`h-2 w-4 rounded-full ${k <= stress ? "bg-blood-bright" : "bg-cream/10"}`} />
                      ))}
                    </div>
                  </div>
                  {contra.length > 0 && (
                    <span className="mt-2 inline-block rounded-full bg-blood/40 px-2 py-0.5 text-[11px] text-[#ffd5d8]">⚠ {contra.length} contradiction{contra.length > 1 ? "s" : ""}</span>
                  )}
                </div>
              </div>

              <div className="font-type space-y-1 text-xs text-cream-dim">
                {claims.length === 0 && quotes.length === 0 && <p className="italic">You haven&apos;t learned much about {first(s.id)} yet.</p>}
                {claims.map((c) => (
                  <p key={c.id}>· {c.label}</p>
                ))}
                {quotes.map((q, k) => (
                  <p key={k} className="italic text-cream/70">
                    “{q.text}”
                  </p>
                ))}
              </div>

              <button className="btn btn-blood mt-auto" disabled={jailed || busy} onClick={() => setConfirm(s)}>
                {jailed ? "Already jailed" : `Accuse ${first(s.id)}`}
              </button>
            </motion.div>
          );
        })}
      </div>

      <AnimatePresence>
        {confirm && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirm(null)}
          >
            <motion.div
              role="dialog"
              aria-modal
              className="panel max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl p-6"
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-4">
                <Portrait suspect={confirm} stress={state.stress[confirm.id]} size={92} emotion="nervous" highlight />
                <div>
                  <p className="font-type text-xs uppercase tracking-[0.3em] text-cream-dim">The accusation</p>
                  <h2 className="font-display text-gradient-gold text-3xl font-bold">{confirm.name}</h2>
                  <p className="mt-1 text-sm text-cream-dim">A wrong arrest jails an innocent, and everyone else gets more careful.</p>
                </div>
              </div>

              <div className="mt-5">
                <h3 className="font-display text-lg text-cream">Lay out your case</h3>
                <p className="font-type text-xs text-cream-dim">
                  Pick up to {MAX_EVIDENCE} pieces of evidence that prove it. Each one that truly points at the killer earns +{EVIDENCE_BONUS}.
                </p>
                {clues.length === 0 ? (
                  <p className="font-type mt-3 rounded-xl border border-cream/10 p-3 text-sm text-cream-dim">You have no evidence. You&apos;re going on instinct alone.</p>
                ) : (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {clues.map((c) => {
                      const on = evidence.includes(c.id);
                      const full = !on && evidence.length >= MAX_EVIDENCE;
                      return (
                        <motion.button
                          key={c.id}
                          onClick={() => toggle(c.id)}
                          disabled={full}
                          whileTap={{ scale: 0.96 }}
                          className={`rounded-xl border p-2.5 text-left text-xs transition ${
                            on ? "border-gold bg-gold/15 text-cream shadow-[0_0_20px_-6px_rgba(212,173,58,0.8)]" : "border-cream/10 text-cream-dim hover:border-gold/40"
                          } ${full ? "opacity-40" : ""}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm text-cream">📎 {c.name}</span>
                            <motion.span
                              initial={false}
                              animate={{ scale: on ? 1 : 0.6, opacity: on ? 1 : 0.3 }}
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? "border-gold bg-gold text-ink" : "border-cream/30"}`}
                            >
                              {on ? "✓" : ""}
                            </motion.span>
                          </div>
                          <div className="mt-1 line-clamp-2 opacity-80">{c.text}</div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button className="btn btn-ghost" onClick={() => setConfirm(null)}>
                  Not yet
                </button>
                <button
                  className="btn btn-blood btn-lg"
                  disabled={busy}
                  onClick={() => {
                    onAccuse(confirm.id, evidence);
                    setConfirm(null);
                    setEvidence([]);
                  }}
                >
                  ⛓ Make the arrest
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
