"use client";
// Illustrated building blocks for the opening film: weather, crime-scene props, a clock.
import { motion, useReducedMotion } from "framer-motion";
import { useMemo } from "react";
import type { Atmosphere } from "@/lib/types";

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

export function Weather({ kind, intensity = 1 }: { kind: Atmosphere; intensity?: number }) {
  const reduce = useReducedMotion();
  const parts = useMemo(() => {
    const r = rand(kind.length * 97);
    const n = Math.round((kind === "rain" ? 90 : kind === "snow" ? 70 : 6) * intensity);
    return Array.from({ length: n }, () => ({ x: r() * 100, d: r(), s: r(), delay: r() * -10 }));
  }, [kind, intensity]);
  if (reduce) return null;

  if (kind === "fog") {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {parts.map((p, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-slate-300/10 blur-3xl"
            style={{ width: `${50 + p.s * 50}vw`, height: `${20 + p.d * 20}vh`, top: `${20 + p.d * 70}%`, left: "-40%" }}
            animate={{ x: ["0vw", "130vw"] }}
            transition={{ duration: 30 + p.s * 30, repeat: Infinity, ease: "linear", delay: p.delay * 3 }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {parts.map((p, i) =>
        kind === "snow" ? (
          <motion.span
            key={i}
            className="absolute rounded-full bg-white"
            style={{ left: `${p.x}%`, top: -10, width: 2 + p.s * 4, height: 2 + p.s * 4, opacity: 0.35 + p.d * 0.5, filter: p.s > 0.7 ? "blur(1px)" : undefined }}
            animate={{ y: ["0vh", "110vh"], x: [0, 20 * (p.d - 0.5), -15 * (p.d - 0.5), 0] }}
            transition={{ duration: 7 + p.d * 8, repeat: Infinity, ease: "linear", delay: p.delay }}
          />
        ) : (
          <motion.span
            key={i}
            className="absolute bg-gradient-to-b from-transparent to-sky-100/60"
            style={{ left: `${p.x}%`, top: -40, width: 1, height: 26 + p.s * 30, rotate: "14deg", opacity: 0.25 + p.d * 0.4 }}
            animate={{ y: ["0vh", "115vh"], x: [0, -60] }}
            transition={{ duration: 0.6 + p.d * 0.5, repeat: Infinity, ease: "linear", delay: p.delay / 8 }}
          />
        ),
      )}
    </div>
  );
}

/** A clock face whose hands sweep to `time` ("9:30", "12:30", "1:45"). */
export function Clock({ time, size = 150 }: { time: string; size?: number }) {
  const [h, m] = time.split(":").map(Number);
  const minDeg = (m / 60) * 360;
  const hourDeg = ((h % 12) / 12) * 360 + (m / 60) * 30;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="drop-shadow-[0_0_30px_rgba(212,173,58,0.25)]">
      <circle cx="50" cy="50" r="46" fill="#14110c" stroke="#b8902c" strokeWidth="3" />
      <circle cx="50" cy="50" r="40" fill="#efe6d2" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="50" y1="13" x2="50" y2={i % 3 ? 17 : 20} stroke="#2a2118" strokeWidth={i % 3 ? 1.2 : 2.4} transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <motion.line
        x1="50" y1="50" x2="50" y2="28" stroke="#2a2118" strokeWidth="3.4" strokeLinecap="round"
        style={{ transformOrigin: "50px 50px" }}
        initial={{ rotate: hourDeg - 90 }} animate={{ rotate: hourDeg }} transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.line
        x1="50" y1="50" x2="50" y2="18" stroke="#7a1018" strokeWidth="2" strokeLinecap="round"
        style={{ transformOrigin: "50px 50px" }}
        initial={{ rotate: minDeg - 1080 }} animate={{ rotate: minDeg }} transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
      />
      <circle cx="50" cy="50" r="2.6" fill="#2a2118" />
    </svg>
  );
}

const draw = (delay = 0, duration = 2.2) => ({
  initial: { pathLength: 0, opacity: 0 },
  animate: { pathLength: 1, opacity: 1 },
  transition: { pathLength: { delay, duration, ease: "easeInOut" as const }, opacity: { delay, duration: 0.2 } },
});

/** Chalk outline of the victim on the floor, drawn stroke by stroke. */
export function ChalkOutline() {
  return (
    <svg viewBox="0 0 400 220" className="w-full max-w-3xl" fill="none" stroke="#f2efe6" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
      <motion.path
        {...draw(0.2, 3)}
        d="M70 110 C70 88 92 80 104 92 C112 80 136 82 150 90 L210 84 C230 70 262 60 282 50 C292 46 298 54 290 62 L244 92 L300 96 C330 86 352 92 356 104 C352 116 330 122 300 116 L246 122 L290 156 C298 164 290 172 280 166 L216 134 L152 136 C138 146 112 142 104 130 C92 142 70 134 70 110Z"
      />
    </svg>
  );
}

export function Prop({ kind }: { kind: "glass" | "vault" | "hook" }) {
  if (kind === "glass") {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full">
        <motion.g initial={{ rotate: 0, x: 0 }} animate={{ rotate: 78, x: 8, y: 22 }} transition={{ delay: 0.6, duration: 0.9, ease: [0.5, 0, 0.75, 0] }} style={{ transformOrigin: "60px 100px" }}>
          <path d="M38 30 L82 30 L76 98 Q60 104 44 98Z" fill="#cfe6ff" fillOpacity="0.15" stroke="#e8f1ff" strokeOpacity="0.7" strokeWidth="2" />
          <path d="M42 66 L78 66 L76 96 Q60 101 44 96Z" fill="#b5772a" opacity="0.8" />
          <path d="M46 36 L48 90" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
        </motion.g>
        <motion.ellipse cx="92" cy="110" rx="2" ry="1" fill="#b5772a" opacity="0.7" initial={{ rx: 2 }} animate={{ rx: 26, ry: 6 }} transition={{ delay: 1.4, duration: 2.5 }} />
      </svg>
    );
  }
  if (kind === "vault") {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full">
        <rect x="10" y="10" width="100" height="100" rx="10" fill="#15161a" stroke="#555" strokeWidth="3" />
        <motion.g style={{ transformOrigin: "14px 60px" }} initial={{ rotateY: 0 }} animate={{ rotateY: -70 }} transition={{ delay: 0.5, duration: 2.2, ease: "easeOut" }}>
          <rect x="14" y="14" width="92" height="92" rx="8" fill="#3b3d44" stroke="#777" strokeWidth="2" />
          <circle cx="60" cy="60" r="20" fill="none" stroke="#9aa" strokeWidth="3" />
          {[0, 60, 120].map((d) => (
            <line key={d} x1="60" y1="40" x2="60" y2="80" stroke="#9aa" strokeWidth="3" transform={`rotate(${d} 60 60)`} />
          ))}
        </motion.g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full">
      <motion.g initial={{ rotate: -40, y: -30, opacity: 0 }} animate={{ rotate: 12, y: 0, opacity: 1 }} transition={{ delay: 0.4, duration: 1.1, type: "spring", stiffness: 80, damping: 9 }} style={{ transformOrigin: "60px 10px" }}>
        <rect x="52" y="8" width="16" height="34" rx="6" fill="#6b4a2a" stroke="#3b2814" strokeWidth="2" />
        <path d="M60 42 L60 74 Q60 100 82 98 Q98 94 92 76" fill="none" stroke="#a7adb5" strokeWidth="7" strokeLinecap="round" />
        <path d="M92 76 L86 84" stroke="#a7adb5" strokeWidth="6" strokeLinecap="round" />
        <motion.path d="M70 96 Q74 104 72 112" stroke="#7a1018" strokeWidth="3" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.6, duration: 1.2 }} />
      </motion.g>
    </svg>
  );
}

export function DetectiveSilhouette() {
  return (
    <svg viewBox="0 0 200 400" className="h-full w-auto">
      <path d="M68 80 Q70 44 100 44 Q130 44 132 80Z" fill="#050506" />
      <ellipse cx="100" cy="80" rx="58" ry="10" fill="#050506" />
      <ellipse cx="100" cy="104" rx="26" ry="30" fill="#050506" />
      <path d="M40 400 L52 190 Q58 140 100 136 Q142 140 148 190 L160 400Z" fill="#050506" />
      <path d="M52 190 L30 300 L44 304 L62 220Z M148 190 L170 300 L156 304 L138 220Z" fill="#050506" />
      <motion.circle cx="128" cy="112" r="2.5" fill="#ff9b3d" animate={{ opacity: [0.4, 1, 0.4], r: [2, 3, 2] }} transition={{ duration: 2.2, repeat: Infinity }} />
    </svg>
  );
}
