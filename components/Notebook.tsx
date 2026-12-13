"use client";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GameState, NotebookClaim, PublicClue, PublicScenario } from "@/lib/types";

type Tab = "clues" | "statements" | "timeline" | "contradictions";

function fmtTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

export default function Notebook({
  pub,
  state,
  clues,
  totalClues,
}: {
  pub: PublicScenario;
  state: GameState;
  clues: PublicClue[];
  totalClues: number;
}) {
  const controls = useAnimationControls();
  const prev = useRef(state.contradictions.length);
  const [tab, setTab] = useState<Tab>("clues");

  useEffect(() => {
    if (state.contradictions.length > prev.current) {
      setTab("contradictions");
      controls.start({
        x: [0, -10, 10, -8, 8, -4, 4, 0],
        boxShadow: ["0 0 0 0 rgba(196,42,55,0)", "0 0 0 4px rgba(196,42,55,0.9)", "0 0 0 0 rgba(196,42,55,0)"],
        transition: { duration: 0.7 },
      });
    }
    prev.current = state.contradictions.length;
  }, [state.contradictions.length, controls]);

  const nameOf = (source: string) => {
    const id = source.split(":")[1];
    return pub.suspects.find((s) => s.id === id)?.short ?? id;
  };
  const statements = state.claims.filter((c) => c.source.startsWith("suspect:"));
  const contradicted = useMemo(() => new Set(state.contradictions.flatMap((c) => [c.a.id, c.b.id])), [state.contradictions]);
  const timeline = useMemo(() => {
    const byTime = new Map<string, NotebookClaim[]>();
    for (const c of [...state.claims].sort((a, b) => a.time.localeCompare(b.time))) {
      byTime.set(c.time, [...(byTime.get(c.time) ?? []), c]);
    }
    return [...byTime.entries()];
  }, [state.claims]);

  const tabs: { id: Tab; label: string; n: number }[] = [
    { id: "clues", label: "Clues", n: clues.length },
    { id: "statements", label: "Statements", n: statements.length },
    { id: "timeline", label: "Timeline", n: timeline.length },
    { id: "contradictions", label: "Contradictions", n: state.contradictions.length },
  ];

  return (
    <motion.aside animate={controls} className="paper flex min-h-[24rem] flex-col overflow-hidden rounded-2xl lg:h-[calc(100vh-6.5rem)]">
      <div className="border-b border-paper-ink/15 px-4 pt-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-bold tracking-wide">Case Notebook</h2>
          <p className="font-type text-[11px] opacity-60">
            {clues.length}/{totalClues} clues
          </p>
        </div>
        <div className="mt-2 flex gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`font-type relative rounded-t-lg px-2.5 py-1.5 text-[11px] transition ${
                tab === t.id ? "text-paper-ink" : "opacity-55 hover:opacity-90"
              } ${t.id === "contradictions" && t.n > 0 ? "text-blood" : ""}`}
            >
              {tab === t.id && <motion.span layoutId="nb-tab" className="absolute inset-0 rounded-t-lg bg-paper-ink/10" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative">
                {t.label}
                {t.n > 0 && <span className={`ml-1 rounded-full px-1.5 text-[10px] ${t.id === "contradictions" ? "bg-blood text-paper" : "bg-paper-ink/15"}`}>{t.n}</span>}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="font-type flex-1 overflow-y-auto px-4 py-3 text-[13px]">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }} className="space-y-2.5">
            {tab === "clues" && (
              <>
                {clues.length === 0 && <p className="opacity-60">Search the rooms to find evidence. Then confront suspects with it.</p>}
                {clues.map((c, i) => (
                  <motion.div
                    key={c.id}
                    initial={{ rotate: -2, opacity: 0, y: 10 }}
                    animate={{ rotate: i % 2 ? 0.6 : -0.6, opacity: 1, y: 0 }}
                    whileHover={{ rotate: 0, scale: 1.02 }}
                    className="rounded-xl bg-white/45 p-2.5 leading-snug shadow-sm ring-1 ring-paper-ink/10"
                  >
                    <div className="font-bold">📎 {c.name}</div>
                    <div className="text-[12px] opacity-80">{c.text}</div>
                    <div className="mt-1 text-[10px] uppercase tracking-widest opacity-50">{pub.rooms.find((r) => r.id === c.room)?.name}</div>
                  </motion.div>
                ))}
              </>
            )}

            {tab === "statements" && (
              <>
                {statements.length === 0 && <p className="opacity-60">Where everyone says they were. Ask about alibis.</p>}
                {statements.map((c) => (
                  <div key={c.id} className={`rounded-lg px-2 py-1 leading-snug ${contradicted.has(c.id) ? "bg-blood/10 text-blood" : ""}`}>
                    <span className="font-bold">{nameOf(c.source)}:</span> {c.label.replace(/^\S+ says /, "")}
                  </div>
                ))}
              </>
            )}

            {tab === "timeline" && (
              <>
                {timeline.length === 0 && <p className="opacity-60">Times and places pile up here as you learn them.</p>}
                <ol className="relative ml-2 border-l-2 border-paper-ink/20">
                  {timeline.map(([time, cs]) => (
                    <li key={time} className="relative mb-3 pl-4">
                      <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full border-2 border-paper bg-paper-ink" />
                      <div className="text-[11px] font-bold uppercase tracking-widest opacity-70">{fmtTime(time)}</div>
                      {cs.map((c) => (
                        <div key={c.id} className={`mt-0.5 leading-snug ${contradicted.has(c.id) ? "font-bold text-blood" : ""}`}>
                          {contradicted.has(c.id) ? "⚠ " : "· "}
                          {c.label}
                        </div>
                      ))}
                    </li>
                  ))}
                </ol>
              </>
            )}

            {tab === "contradictions" && (
              <>
                {state.contradictions.length === 0 && <p className="opacity-60">None yet. Compare what suspects say against the evidence and each other.</p>}
                {state.contradictions.map((c) => (
                  <motion.div
                    key={c.id}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="rounded-xl border-l-4 border-blood bg-blood/10 px-3 py-2 leading-snug text-blood"
                  >
                    <div className="font-bold">⚠ {c.a.label}</div>
                    <div className="text-[12px]">vs. {c.b.label}</div>
                  </motion.div>
                ))}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.aside>
  );
}
