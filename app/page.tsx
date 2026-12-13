"use client";
import Link from "next/link";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useEffect, useState } from "react";
import { getPublicScenario, scenarioSummaries } from "@/lib/publicScenarios";
import { loadGame, storage } from "@/lib/client/storage";
import SoundToggle from "@/components/SoundToggle";
import PasscodeGate from "@/components/PasscodeGate";
import Portrait from "@/components/Portrait";
import type { GameState, ScenarioSummary } from "@/lib/types";

const TITLE = "The Case Files";

function CaseCard({
  c,
  i,
  saved,
  onRestart,
}: {
  c: ScenarioSummary;
  i: number;
  saved: GameState | null | undefined;
  onRestart: () => void;
}) {
  const pub = getPublicScenario(c.id)!;
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [6, -6]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(mx, [0, 1], [-8, 8]), { stiffness: 200, damping: 20 });
  const glare = useTransform([mx, my], ([x, y]: number[]) => `radial-gradient(circle at ${x * 100}% ${y * 100}%, rgba(255,240,200,0.14), transparent 55%)`);
  const inProgress = saved && saved.phase !== "verdict" && (saved.phase !== "intro" || saved.questionsUsed > 0);

  return (
    <motion.article
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.3 + i * 0.12, type: "spring", stiffness: 120, damping: 18 }}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width);
        my.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        mx.set(0.5);
        my.set(0.5);
      }}
      className="panel panel-hover group relative flex flex-col overflow-hidden rounded-3xl"
    >
      <motion.div className="pointer-events-none absolute inset-0 z-10" style={{ background: glare }} />
      <div className="relative h-48 overflow-hidden">
        <div className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-110" style={{ backgroundImage: `url(${c.background})` }} />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-2 via-ink-2/30 to-transparent" />
        <span className="font-type absolute left-4 top-4 rounded-full bg-black/60 px-3 py-1 text-xs text-gold-soft backdrop-blur">
          Case No. {i + 1} · {c.year}
        </span>
        {saved?.phase === "verdict" && (
          <span className="stamp absolute right-4 top-4 rounded bg-black/50 px-2 text-xs">SOLVED</span>
        )}
        <div className="absolute inset-x-0 bottom-0 flex justify-center -space-x-2 pb-2">
          {pub.suspects.map((s, k) => (
            <motion.div
              key={s.id}
              className="transition-transform duration-300 group-hover:-translate-y-1"
              style={{ transitionDelay: `${k * 40}ms` }}
              whileHover={{ y: -6, zIndex: 5, scale: 1.1 }}
              title={`${s.name}, ${s.role}`}
            >
              <Portrait suspect={s} size={44} rounded="rounded-full" />
            </motion.div>
          ))}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h2 className="font-display text-2xl font-bold text-cream">{c.title}</h2>
        <p className="font-type text-xs text-cream-dim">{c.setting}</p>
        <p className="text-sm leading-relaxed text-cream/80">{c.blurb}</p>
        <div className="relative z-20 mt-auto flex flex-wrap gap-2 pt-2">
          {inProgress ? (
            <>
              <Link className="btn btn-blood" href={`/play/${c.id}`}>
                Continue · round {saved!.round}
              </Link>
              <button className="btn btn-ghost" onClick={onRestart}>
                Restart
              </button>
            </>
          ) : (
            <Link
              className="btn btn-blood"
              href={`/play/${c.id}`}
              onClick={() => {
                if (saved?.phase === "verdict") storage.remove(`mm:${c.id}`);
              }}
            >
              {saved?.phase === "verdict" ? `Score ${saved.verdict?.score ?? "?"} · Play again` : "▶ Open the case"}
            </Link>
          )}
        </div>
      </div>
    </motion.article>
  );
}

export default function Home() {
  const cases = scenarioSummaries();
  const [saved, setSaved] = useState<Record<string, GameState | null>>({});
  const [gate, setGate] = useState<"checking" | "need" | "ok">("checking");
  const [mode, setMode] = useState<string | null>(null);

  useEffect(() => {
    // Read saved games after mount (localStorage is unavailable during server render).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(Object.fromEntries(cases.map((c) => [c.id, loadGame(c.id)])));
    fetch("/api/status", { headers: { "x-passcode": storage.get("mm:passcode") ?? "" } })
      .then(async (r) => {
        if (r.status === 401) return setGate("need");
        setGate("ok");
        const j = await r.json().catch(() => null);
        if (j?.mock) setMode("Demo mode: suspects use scripted answers (no AI calls).");
      })
      .catch(() => setGate("ok"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gate === "need") return <PasscodeGate onOk={() => setGate("ok")} />;

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-12">
      <div className="mb-12 flex flex-wrap items-start justify-between gap-4">
        <div>
          <motion.p
            className="font-type text-xs uppercase tracking-[0.35em] text-cream-dim"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
          >
            A neurosymbolic noir mystery
          </motion.p>
          <h1 className="font-display text-5xl font-black tracking-wide sm:text-7xl" aria-label={TITLE}>
            {TITLE.split("").map((ch, i) => (
              <motion.span
                key={i}
                className="text-gradient-gold inline-block"
                initial={{ opacity: 0, y: 24, rotateX: -80 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ delay: 0.05 + i * 0.035, type: "spring", stiffness: 220, damping: 16 }}
              >
                {ch === " " ? "\u00a0" : ch}
              </motion.span>
            ))}
          </h1>
          <motion.p className="mt-3 max-w-xl leading-relaxed text-cream-dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
            You are the detective. The suspects are AI, but a rules engine decides what each one knows, hides, and lies about.
            Search the scene. Break their stories. Make the arrest.
          </motion.p>
        </div>
        <SoundToggle />
      </div>

      {mode && (
        <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="font-type mb-6 inline-block rounded-full border border-gold/30 bg-gold/5 px-4 py-1.5 text-xs text-gold-soft">
          {mode}
        </motion.p>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {cases.map((c, i) => (
          <CaseCard
            key={c.id}
            c={c}
            i={i}
            saved={saved[c.id]}
            onRestart={() => {
              storage.remove(`mm:${c.id}`);
              setSaved((x) => ({ ...x, [c.id]: null }));
            }}
          />
        ))}
      </div>

      <footer className="font-type mt-14 text-center text-xs text-cream-dim/70">
        CMSC 612 · Neurosymbolic Text Generation · Suspects voiced by Claude Haiku, constrained by a symbolic game engine.
      </footer>
    </main>
  );
}
