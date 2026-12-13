"use client";
// The opening film: each narration line is a camera shot (establishing, crime scene, lineup,
// close-ups, the detective's entrance) with letterbox bars, Ken Burns moves and subtitles.
import { AnimatePresence, motion } from "framer-motion";
import { useMemo } from "react";
import type { NarrationLine } from "@/lib/narrator";
import type { Atmosphere, PublicSuspect, Shot } from "@/lib/types";
import { useNarration, useVoices } from "./Narrator";
import Portrait from "./Portrait";
import { ChalkOutline, Clock, DetectiveSilhouette, Prop, Weather } from "./SceneArt";

const KB = [
  { from: { scale: 1.18, x: "-3%", y: "2%" }, to: { scale: 1.04, x: "2%", y: "-1%" } },
  { from: { scale: 1.05, x: "3%", y: "-2%" }, to: { scale: 1.2, x: "-2%", y: "1%" } },
  { from: { scale: 1.12, x: "0%", y: "4%" }, to: { scale: 1.02, x: "0%", y: "-2%" } },
];

function shotFor(line: NarrationLine): Shot {
  return line.shot ?? (line.speakerId ? { type: "closeup" } : { type: "title" });
}

function Backdrop({ background, k, dim = 0.55 }: { background: string; k: number; dim?: number }) {
  const kb = KB[k % KB.length];
  return (
    <>
      <motion.div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${background})` }}
        initial={kb.from}
        animate={kb.to}
        transition={{ duration: 14, ease: "linear" }}
      />
      <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${dim})` }} />
    </>
  );
}

function Caption({ text, delay = 0.6 }: { text: string; delay?: number }) {
  return (
    <motion.div
      className="font-type absolute right-6 top-[calc(9vh+1.5rem)] z-20 rounded-lg border border-gold/30 bg-black/60 px-3 py-1.5 text-xs uppercase tracking-[0.3em] text-gold-soft sm:right-12 sm:text-sm"
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.6 }}
    >
      {text}
    </motion.div>
  );
}

function ShotView({
  shot,
  line,
  idx,
  background,
  atmosphere,
  suspects,
}: {
  shot: Shot;
  line: NarrationLine;
  idx: number;
  background: string;
  atmosphere: Atmosphere;
  suspects: PublicSuspect[];
}) {
  const speaker = suspects.find((s) => s.id === line.speakerId);

  switch (shot.type) {
    case "establishing":
      return (
        <>
          <Backdrop background={background} k={idx} dim={0.25} />
          <Weather kind={atmosphere} />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40" />
          {shot.caption && <Caption text={shot.caption} />}
        </>
      );

    case "crime":
      return (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,#3a2f25_0%,#120e0b_60%,#050404_100%)]" />
          <div
            className="absolute inset-0 opacity-30"
            style={{ backgroundImage: "repeating-linear-gradient(90deg, rgba(0,0,0,0.5) 0 2px, transparent 2px 90px)" }}
          />
          <motion.div className="absolute inset-0 flex items-center justify-center" initial={{ scale: 1.15, rotate: -2 }} animate={{ scale: 1, rotate: 0 }} transition={{ duration: 10, ease: "easeOut" }}>
            <div className="relative w-[82%] max-w-4xl">
              <ChalkOutline />
              {shot.prop && (
                <div className="absolute right-[2%] top-[-8%] h-[38%] w-[22%] min-w-24">
                  <Prop kind={shot.prop} />
                </div>
              )}
              {["1", "2"].map((n, i) => (
                <motion.div
                  key={n}
                  className="font-type absolute flex h-8 w-7 items-center justify-center rounded-sm bg-yellow-400 text-sm font-bold text-black shadow-lg"
                  style={{ left: i ? "64%" : "18%", top: i ? "70%" : "8%" }}
                  initial={{ y: -30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 2.4 + i * 0.4, type: "spring", stiffness: 260, damping: 14 }}
                >
                  {n}
                </motion.div>
              ))}
            </div>
          </motion.div>
          {shot.time && (
            <motion.div className="absolute left-6 top-[calc(9vh+1.5rem)] sm:left-12" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}>
              <Clock time={shot.time} size={120} />
            </motion.div>
          )}
          {/* Police camera flashes */}
          <motion.div
            className="pointer-events-none absolute inset-0 bg-white"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.85, 0, 0, 0.6, 0] }}
            transition={{ delay: 1.2, duration: 2.2, times: [0, 0.05, 0.2, 0.6, 0.65, 0.8] }}
          />
          {shot.caption && <Caption text={shot.caption} delay={1} />}
        </>
      );

    case "lineup":
      return (
        <>
          <div className="absolute inset-0 bg-[#0d0e10]" />
          <div className="absolute inset-x-0 top-[14%] bottom-[22%]">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="absolute inset-x-0 border-t border-cream/15" style={{ top: `${i * 16}%` }}>
                <span className="font-type absolute left-3 -top-3 text-[10px] text-cream/40">{`${7 - i}'`}</span>
              </div>
            ))}
          </div>
          <div className="absolute inset-x-0 top-[20vh] flex justify-center gap-[2vw]">
            {suspects.map((s, i) => (
              <motion.div key={s.id} className="relative" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.35, duration: 0.7 }}>
                <motion.div
                  className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(255,240,200,0.25),transparent_65%)]"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0.6, 1] }}
                  transition={{ delay: 0.5 + i * 0.35, duration: 0.6 }}
                />
                <Portrait suspect={s} size="min(15vw, 130px)" silhouette rounded="rounded-t-[999px] rounded-b-xl" />
                <div className="font-type mt-2 text-center text-xs text-cream/50">No. {i + 1}</div>
              </motion.div>
            ))}
          </div>
          {shot.caption && <Caption text={shot.caption} delay={2.4} />}
        </>
      );

    case "closeup":
      if (!speaker) return null;
      return (
        <>
          <Backdrop background={background} k={idx} dim={0.75} />
          <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at 35% 45%, ${speaker.accent}55, transparent 60%)` }} />
          <div className="absolute inset-0 flex items-center justify-center sm:justify-start sm:pl-[12vw]">
            <motion.div initial={{ scale: 0.92, opacity: 0, x: -30 }} animate={{ scale: 1.04, opacity: 1, x: 0 }} transition={{ duration: 6, ease: [0.22, 1, 0.36, 1] }}>
              <Portrait suspect={speaker} size="min(62vw, 300px)" emotion={line.emotion} rounded="rounded-[2rem]" highlight />
            </motion.div>
          </div>
          <motion.div
            className="absolute right-6 top-[calc(9vh+2rem)] max-w-xs text-right sm:right-[10vw] sm:top-[30%] sm:text-left"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="font-type text-xs uppercase tracking-[0.35em] text-cream-dim">Suspect</div>
            <div className="font-display text-gradient-gold text-4xl font-black sm:text-6xl">{speaker.name}</div>
            <motion.div className="mt-2 h-px bg-gold/60" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.9, duration: 0.8 }} style={{ originX: 0 }} />
            <div className="font-type mt-2 text-sm text-cream">{speaker.role}</div>
          </motion.div>
        </>
      );

    case "detective":
      return (
        <>
          <Backdrop background={background} k={idx} dim={0.7} />
          <Weather kind={atmosphere} intensity={0.6} />
          <div className="absolute inset-0 flex items-end justify-center pb-[9vh]">
            <motion.div
              className="absolute bottom-[9vh] h-[70vh] w-[34vh] bg-gradient-to-t from-amber-200/50 via-amber-100/25 to-amber-50/5"
              style={{ clipPath: "polygon(20% 0, 80% 0, 100% 100%, 0 100%)" }}
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 1.4, ease: "easeOut" }}
            />
            <motion.div className="relative h-[62vh]" initial={{ scale: 0.55, y: 40, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ delay: 0.8, duration: 5, ease: "easeOut" }}>
              <DetectiveSilhouette />
            </motion.div>
          </div>
          <Caption text="Enter the detective" delay={1.4} />
        </>
      );

    default:
      return (
        <>
          <Backdrop background={background} k={idx} dim={0.8} />
          <Weather kind={atmosphere} intensity={0.4} />
        </>
      );
  }
}

export default function Cinematic({
  title,
  kicker,
  background,
  atmosphere,
  lines,
  suspects,
  onDone,
  startLabel = "Roll the film",
}: {
  title: string;
  kicker?: string;
  background: string;
  atmosphere: Atmosphere;
  lines: NarrationLine[];
  suspects: PublicSuspect[];
  onDone: () => void;
  startLabel?: string;
}) {
  const n = useNarration(lines, onDone);
  const voices = useVoices();
  const started = n.idx >= 0;
  const line = started ? lines[n.idx] : null;
  const words = useMemo(() => (line ? line.text.split(" ") : []), [line]);

  return (
    <div className="letterbox fixed inset-0 z-40 overflow-hidden bg-black">
      <AnimatePresence mode="sync">
        {!started ? (
          <motion.div key="title" className="absolute inset-0" exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
            <Backdrop background={background} k={0} dim={0.6} />
            <Weather kind={atmosphere} />
            <div className="relative z-20 flex h-full flex-col items-center justify-center gap-6 px-6 text-center">
              <motion.p className="font-type text-xs uppercase tracking-[0.5em] text-cream-dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                {kicker ?? "The Case Files presents"}
              </motion.p>
              <motion.h1
                className="font-display text-gradient-gold text-5xl font-black tracking-wide sm:text-7xl"
                initial={{ opacity: 0, letterSpacing: "0.3em", filter: "blur(8px)" }}
                animate={{ opacity: 1, letterSpacing: "0.02em", filter: "blur(0px)" }}
                transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
              >
                {title}
              </motion.h1>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }} className="flex flex-col items-center gap-4">
                <p className="font-type text-sm text-cream-dim">
                  {n.sound ? "Narration is on. Turn your volume up." : "Sound is off. The film plays with subtitles."}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button className="btn btn-blood btn-lg" onClick={n.start} autoFocus>
                    ▶ {startLabel}
                  </button>
                  <button className="btn btn-ghost" onClick={n.skip}>
                    Skip the film
                  </button>
                </div>
              </motion.div>
            </div>
          </motion.div>
        ) : (
          line && (
            <motion.div
              key={n.idx}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9 }}
            >
              <ShotView shot={shotFor(line)} line={line} idx={n.idx} background={background} atmosphere={atmosphere} suspects={suspects} />
            </motion.div>
          )
        )}
      </AnimatePresence>

      {started && (
        <>
          {/* progress segments */}
          <div className="absolute left-0 right-0 top-[calc(9vh-0.75rem)] z-40 flex gap-1 px-6 sm:px-12">
            {lines.map((_, i) => (
              <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                <motion.div
                  className="h-full rounded-full bg-gold"
                  initial={false}
                  animate={{ width: i < n.idx ? "100%" : i === n.idx ? ["0%", "100%"] : "0%" }}
                  transition={i === n.idx ? { duration: Math.max(2.5, lines[i].text.length * 0.06), ease: "linear" } : { duration: 0.3 }}
                />
              </div>
            ))}
          </div>

          {/* subtitles */}
          <div className="absolute inset-x-0 bottom-[calc(9vh+1rem)] z-40 flex justify-center px-6">
            <AnimatePresence mode="wait">
              <motion.p
                key={n.idx}
                className="font-display max-w-3xl rounded-2xl bg-black/55 px-5 py-3 text-center text-lg leading-relaxed text-cream backdrop-blur-sm sm:text-2xl"
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
              >
                {words.map((w, i) => (
                  <motion.span key={i} initial={{ opacity: 0, filter: "blur(4px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ delay: i * 0.045, duration: 0.3 }}>
                    {w}{" "}
                  </motion.span>
                ))}
              </motion.p>
            </AnimatePresence>
          </div>

          {/* controls (inside the bottom letterbox bar) */}
          <div className="absolute inset-x-0 bottom-0 z-50 flex h-[9vh] items-center justify-between gap-3 px-6 sm:px-12">
            <span className="font-type text-xs text-cream-dim">
              Scene {n.idx + 1} / {lines.length}
            </span>
            <div className="flex items-center gap-2">
              {n.sound && voices.length > 0 && (
                <select className="field hidden px-2 py-1 text-xs sm:block" value={n.voice ?? ""} onChange={(e) => n.setVoice(e.target.value)} aria-label="Narrator voice">
                  <option value="">Default voice</option>
                  {voices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              )}
              <button className="btn btn-sm" onClick={n.next}>
                Next ›
              </button>
              <button className="btn btn-ghost btn-sm" onClick={n.skip}>
                Skip ››
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
