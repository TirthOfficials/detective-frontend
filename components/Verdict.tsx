"use client";
import Link from "next/link";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect } from "react";
import { speak, stopSpeaking } from "@/lib/narrator";
import { useSound } from "@/lib/client/useSound";
import { sfx } from "@/lib/client/sfx";
import { FREE_QUESTIONS } from "@/lib/rules";
import type { GameState, PublicScenario, Reveal } from "@/lib/types";
import Portrait from "./Portrait";
import { Weather } from "./SceneArt";

function CountUp({ to }: { to: number }) {
  const v = useMotionValue(0);
  const shown = useTransform(v, (x) => Math.round(x));
  useEffect(() => {
    const c = animate(v, to, { duration: 1.6, delay: 1.2, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [to, v]);
  return <motion.span>{shown}</motion.span>;
}

export default function Verdict({
  pub,
  state,
  verdict,
  onReplay,
}: {
  pub: PublicScenario;
  state: GameState;
  verdict: Reveal & { won: boolean };
  onReplay: () => void;
}) {
  const [sound] = useSound();
  const culprit = pub.suspects.find((s) => s.id === verdict.culprit)!;
  const evidence = verdict.evidence ?? [];

  useEffect(() => {
    void sfx.gavel(sound);
    const t = setTimeout(() => void speak(verdict.narration, { enabled: sound }), 1200);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-10">
      <div className="fixed inset-0 bg-cover bg-center opacity-20" style={{ backgroundImage: `url(${pub.background})` }} />
      <div className="fixed inset-0">
        <Weather kind={pub.atmosphere} intensity={0.5} />
      </div>
      <div className="relative mx-auto max-w-3xl">
        <motion.div initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 120 }} className="text-center">
          <p className="font-type text-sm uppercase tracking-[0.3em] text-cream-dim">{pub.title} · Verdict</p>
          <h1 className="font-display text-gradient-gold mt-2 text-5xl font-black sm:text-7xl">{verdict.won ? "Case closed." : "Closed, the hard way."}</h1>
          <p className="mt-2 text-cream-dim">
            {verdict.won
              ? `You caught the killer in round ${state.round}${state.wrongAccusations ? ` after ${state.wrongAccusations} wrong arrest${state.wrongAccusations > 1 ? "s" : ""}` : ", first try"}.`
              : "Every innocent is behind bars. The last one standing is the killer."}
          </p>
        </motion.div>

        <div className="my-10 flex flex-col items-center gap-4">
          <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -4 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ delay: 0.4, type: "spring", stiffness: 160, damping: 14 }}>
            <Portrait suspect={culprit} size={180} stress={5} emotion={verdict.won ? "shocked" : "smug"} rounded="rounded-[2rem]" highlight />
          </motion.div>
          <motion.div
            className="stamp rounded-md px-4 py-1 text-xl"
            initial={{ scale: 3, opacity: 0, rotate: 8 }}
            animate={{ scale: 1, opacity: 1, rotate: -8 }}
            transition={{ delay: 1, type: "spring", stiffness: 400, damping: 18 }}
          >
            GUILTY · {culprit.name.toUpperCase()}
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }} className="panel rounded-3xl p-6">
          <p className="font-display text-lg leading-relaxed text-cream">{verdict.narration}</p>
          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <div className="rounded-2xl bg-black/20 p-3">
              <dt className="font-type text-xs uppercase tracking-widest text-gold">Motive</dt>
              <dd className="mt-1 text-cream-dim">{verdict.motive}</dd>
            </div>
            <div className="rounded-2xl bg-black/20 p-3">
              <dt className="font-type text-xs uppercase tracking-widest text-gold">Method</dt>
              <dd className="mt-1 text-cream-dim">{verdict.method}</dd>
            </div>
          </dl>
        </motion.div>

        {evidence.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5 }} className="panel mt-6 rounded-3xl p-6">
            <h2 className="font-display mb-3 text-xl text-cream">Your case</h2>
            <ul className="space-y-2">
              {evidence.map((e, i) => (
                <motion.li
                  key={e.clueId}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1.7 + i * 0.15 }}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${e.supports ? "bg-emerald-900/30 text-emerald-100" : "bg-cream/5 text-cream-dim"}`}
                >
                  <span>📎 {e.name}</span>
                  <span className="font-type text-xs">{e.supports ? "✓ points to the killer" : "✗ beside the point"}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.7 }} className="paper mt-6 rounded-3xl p-6">
          <h2 className="font-display mb-3 text-xl font-bold">What really happened</h2>
          <ol className="relative ml-2 border-l-2 border-paper-ink/20">
            {verdict.timeline.map((t, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.9 + i * 0.08 }} className="font-type relative mb-2 pl-4 text-sm">
                <span className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full border-2 border-paper bg-paper-ink" />
                <b>{t.time}</b> {t.event}
              </motion.li>
            ))}
          </ol>
        </motion.div>

        <div className="mt-10 flex flex-col items-center gap-5 text-center">
          <div>
            <div className="font-type text-xs uppercase tracking-widest text-cream-dim">Score</div>
            <div className="font-display text-gradient-gold text-7xl font-black">
              <CountUp to={verdict.score} />
            </div>
            <div className="font-type mt-1 text-xs text-cream-dim">
              100 − 20 × {state.wrongAccusations} wrong arrests − {Math.max(0, state.questionsUsed - FREE_QUESTIONS)} extra questions ({state.questionsUsed} asked,{" "}
              {FREE_QUESTIONS} free){verdict.bonus ? ` + ${verdict.bonus} evidence bonus` : ""}
            </div>
          </div>
          <div className="flex gap-3">
            <button className="btn" onClick={onReplay}>
              ↺ Play again
            </button>
            <Link className="btn btn-blood" href="/">
              Other cases ›
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
