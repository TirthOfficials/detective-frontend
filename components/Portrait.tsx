"use client";
// Suspect portrait: an animated procedural face in a rounded frame with a stress glow.
import { motion } from "framer-motion";
import { stressLevel } from "@/lib/rules";
import type { Emotion, PublicSuspect } from "@/lib/types";
import Face from "./Face";

/** Resting expression when the suspect isn't reacting to a specific answer. */
export function restingEmotion(stress: number): Emotion {
  const level = stressLevel(stress);
  return level === "agitated" ? "nervous" : level === "tense" ? "defensive" : "neutral";
}

export default function Portrait({
  suspect,
  stress = 0,
  size = 96,
  active = false,
  jailed = false,
  highlight = false,
  emotion,
  talking = false,
  silhouette = false,
  rounded = "rounded-2xl",
}: {
  suspect: PublicSuspect;
  stress?: number;
  size?: number | string; // px, or any CSS width (height follows at 5:6)
  active?: boolean;
  jailed?: boolean;
  highlight?: boolean;
  emotion?: Emotion;
  talking?: boolean;
  silhouette?: boolean;
  rounded?: string;
}) {
  const glow = highlight
    ? `0 0 0 2px var(--gold), 0 0 28px rgba(201,162,39,0.55)`
    : stress > 0
      ? `0 0 0 2px rgba(179,32,44,${0.3 + stress * 0.12}), 0 0 ${6 + stress * 6}px rgba(179,32,44,${0.25 + stress * 0.1})`
      : active
        ? `0 0 0 2px var(--gold)`
        : `0 0 0 1px rgba(201,162,39,0.22)`;
  return (
    <motion.div
      className={`relative shrink-0 overflow-hidden bg-ink-3 ${rounded}`}
      style={{ width: size, aspectRatio: "5 / 6" }}
      animate={{ boxShadow: glow, opacity: jailed ? 0.45 : 1 }}
      transition={{ duration: 0.4 }}
    >
      <Face
        traits={suspect.face}
        accent={suspect.accent}
        seed={suspect.id}
        emotion={jailed ? "sad" : (emotion ?? restingEmotion(stress))}
        talking={talking && !jailed}
        silhouette={silhouette}
        className={`h-full w-full ${jailed ? "grayscale" : ""}`}
      />
      {jailed && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(90deg, transparent 0 14%, rgba(0,0,0,0.8) 14% 18%)" }} />
          <span className="stamp relative rounded bg-ink/70 px-1 text-[10px]">JAILED</span>
        </div>
      )}
    </motion.div>
  );
}
