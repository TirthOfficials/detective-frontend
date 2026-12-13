"use client";
// Procedural, animated noir character face (pure SVG + framer-motion, no image assets).
// Blinks, glances around, lip-syncs while `talking`, and changes expression with `emotion`.
import { motion, useReducedMotion } from "framer-motion";
import { useId, useMemo } from "react";
import type { Emotion, FaceTraits } from "@/lib/types";

// Brow paths (eye centers at x=48 and x=72). Same command shape so framer can morph between them.
const BROWS: Record<Emotion, [string, string]> = {
  neutral: ["M41 53 Q47 51 54 53", "M66 53 Q73 51 79 53"],
  nervous: ["M41 54 Q47 50 54 50", "M66 50 Q73 50 79 54"],
  angry: ["M41 50 Q48 52 55 56", "M65 56 Q72 52 79 50"],
  defensive: ["M41 55 Q47 54 54 55", "M66 55 Q73 54 79 55"],
  sad: ["M41 55 Q47 52 54 50", "M66 50 Q73 52 79 55"],
  smug: ["M41 54 Q47 53 54 54", "M66 50 Q73 47 79 50"],
  shocked: ["M41 48 Q47 45 54 47", "M66 47 Q73 45 79 48"],
};

const MOUTHS: Record<Emotion, string> = {
  neutral: "M52 87 Q56 88 60 88 Q64 88 68 87",
  nervous: "M52 88 Q56 85.5 60 88 Q64 90.5 68 88",
  angry: "M52 90 Q56 86 60 86 Q64 86 68 90",
  defensive: "M53 88 Q56 88 60 88 Q64 88 67 88",
  sad: "M53 90 Q56 87 60 87 Q64 87 67 90",
  smug: "M52 88 Q57 89 61 88 Q66 87 69 84",
  shocked: "M55 88 Q57 86 60 86 Q63 86 65 88",
};

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const r = c((n >> 16) & 255), g = c((n >> 8) & 255), b = c(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function seeded(id: string) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 1000) / 1000;
}

export default function Face({
  traits,
  accent,
  seed,
  emotion = "neutral",
  talking = false,
  silhouette = false,
  className,
}: {
  traits: FaceTraits;
  accent: string;
  seed: string;
  emotion?: Emotion;
  talking?: boolean;
  silhouette?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const rnd = useMemo(() => seeded(seed), [seed]);
  const timing = useMemo(() => ({ blink: 2.5 + rnd() * 3, gaze: 4 + rnd() * 3, bob: 3.2 + rnd() * 1.5 }), [rnd]);

  const x = traits.extras;
  const has = (e: string) => x.includes(e);
  const skin = silhouette ? "#0d0c10" : traits.skin;
  const skinDark = silhouette ? "#0d0c10" : shade(traits.skin, -0.12);
  const hair = silhouette ? "#0d0c10" : traits.hair;
  const suit = silhouette ? "#0d0c10" : traits.suit;
  const shirt = silhouette ? "#0d0c10" : traits.shirt;
  const ink = "#24160f";
  const lip = has("lipstick") ? "#9e2235" : shade(traits.skin, -0.3);
  const hat = has("fedora") || has("police-cap") || has("captain-cap") || has("flat-cap");
  const agitated = emotion === "angry" || emotion === "nervous" || emotion === "shocked";
  const anim = !reduce && !silhouette;

  return (
    <svg viewBox="0 0 120 144" className={className} role="img" aria-hidden>
      <defs>
        <radialGradient id={`bg${uid}`} cx="65%" cy="28%" r="85%">
          <stop offset="0" stopColor={accent} stopOpacity={silhouette ? 0.35 : 0.6} />
          <stop offset="0.6" stopColor="#1a171d" />
          <stop offset="1" stopColor="#0b0b0d" />
        </radialGradient>
        <linearGradient id={`rim${uid}`} x1="1" x2="0">
          <stop offset="0" stopColor={accent} stopOpacity="0.55" />
          <stop offset="0.4" stopColor={accent} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`shade${uid}`} cx="40%" cy="35%" r="75%">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </radialGradient>
      </defs>
      <rect width="120" height="144" fill={`url(#bg${uid})`} />

      <motion.g
        animate={anim ? (agitated ? { x: [0, -0.6, 0.6, 0], y: [0, -0.5, 0] } : { y: [0, -1.4, 0] }) : undefined}
        transition={{ duration: agitated ? 0.5 : timing.bob, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* Long hair behind the head */}
        {traits.hairStyle === "waves" && (
          <path d="M30 64 Q26 26 60 26 Q94 26 90 64 Q95 94 84 104 L36 104 Q25 94 30 64Z" fill={hair} />
        )}
        {traits.hairStyle === "bob" && <path d="M30 62 Q27 27 60 27 Q93 27 90 62 L91 84 Q84 89 78 84 L42 84 Q36 89 29 84Z" fill={hair} />}
        {traits.hairStyle === "bun" && <circle cx="60" cy="27" r="10" fill={hair} />}

        {/* Shoulders, shirt, neck */}
        <path d="M8 144 C12 112 34 100 60 100 C86 100 108 112 112 144Z" fill={suit} />
        <rect x="50" y="80" width="20" height="24" rx="6" fill={skinDark} />
        {traits.gender === "f" && traits.shirt === traits.suit ? (
          <path d="M44 101 Q60 124 76 101Z" fill={skinDark} />
        ) : (
          <path d="M48 101 L60 124 L72 101Z" fill={shirt} />
        )}
        {has("tie") && <path d="M57.5 104 L62.5 104 L64 122 L60 128 L56 122Z" fill={silhouette ? suit : shade(accent, -0.25)} />}
        {has("bowtie") && (
          <g fill={silhouette ? suit : "#111"}>
            <path d="M60 106 L51 101 L51 111Z" />
            <path d="M60 106 L69 101 L69 111Z" />
            <circle cx="60" cy="106" r="2" />
          </g>
        )}
        {has("clerical") && <rect x="55" y="100" width="10" height="5" rx="1" fill={silhouette ? suit : "#f4f1ea"} />}
        {has("pearls") && (
          <g fill={silhouette ? suit : "#efe9dc"}>
            {[-12, -8, -4, 0, 4, 8, 12].map((d) => (
              <circle key={d} cx={60 + d} cy={110 - Math.abs(d) * 0.4} r="1.7" />
            ))}
          </g>
        )}
        {/* lapels */}
        {traits.gender === "m" && traits.suit !== traits.shirt && (
          <g fill={shade(traits.suit, -0.08)} opacity={silhouette ? 0 : 1}>
            <path d="M48 101 L60 124 L44 118 L40 106Z" />
            <path d="M72 101 L60 124 L76 118 L80 106Z" />
          </g>
        )}

        {/* Head */}
        <ellipse cx="34" cy="65" rx="4" ry="6" fill={skinDark} />
        <ellipse cx="86" cy="65" rx="4" ry="6" fill={skinDark} />
        {has("earrings") && !silhouette && (
          <>
            <circle cx="34" cy="73" r="2.2" fill="#e8c766" />
            <circle cx="86" cy="73" r="2.2" fill="#e8c766" />
          </>
        )}
        <ellipse cx="60" cy="62" rx="26" ry="31" fill={skin} />
        {!silhouette && <ellipse cx="60" cy="62" rx="26" ry="31" fill={`url(#shade${uid})`} />}

        {!silhouette && (
          <>
            {/* Cheeks: flush when angry/nervous */}
            <motion.g animate={{ opacity: emotion === "angry" ? 0.55 : emotion === "nervous" || emotion === "shocked" ? 0.3 : 0.08 }}>
              <ellipse cx="44" cy="74" rx="6" ry="3.5" fill="#d0464e" />
              <ellipse cx="76" cy="74" rx="6" ry="3.5" fill="#d0464e" />
            </motion.g>

            {/* Eyes */}
            <motion.g
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
              animate={anim ? { scaleY: [1, 1, 0.08, 1] } : undefined}
              transition={{ duration: 0.22, times: [0, 0.4, 0.6, 1], repeat: Infinity, repeatDelay: timing.blink }}
            >
              {[48, 72].map((cx) => (
                <g key={cx}>
                  <ellipse cx={cx} cy="63" rx={emotion === "shocked" ? 5 : 4.4} ry={emotion === "shocked" ? 4 : 3.1} fill="#f3eee4" />
                  <motion.circle
                    cy="63"
                    r={emotion === "shocked" ? 1.8 : 2.3}
                    fill={ink}
                    animate={anim ? { cx: [cx, cx + 1.4, cx + 1.4, cx - 1.4, cx - 1.4, cx] } : { cx }}
                    transition={{ duration: timing.gaze * 2, repeat: Infinity, times: [0, 0.1, 0.45, 0.55, 0.9, 1] }}
                  />
                  <path d={`M${cx - 4.6} 61.5 Q${cx} 58.5 ${cx + 4.6} 61.5`} stroke={shade(traits.skin, -0.35)} strokeWidth="1.1" fill="none" />
                </g>
              ))}
            </motion.g>

            {/* Brows */}
            {BROWS[emotion].map((d, i) => (
              <motion.path
                key={i}
                initial={false}
                animate={{ d }}
                transition={{ type: "spring", stiffness: 220, damping: 18 }}
                stroke={traits.hairStyle === "bald" ? shade(traits.hair, -0.2) : shade(traits.hair, -0.05)}
                strokeWidth="2.6"
                strokeLinecap="round"
                fill="none"
              />
            ))}

            {/* Nose */}
            <path d="M60 64 Q56.5 75 59 77 Q61 78.5 64 76.5" stroke={shade(traits.skin, -0.28)} strokeWidth="1.3" fill="none" strokeLinecap="round" />

            {/* Mouth */}
            {talking || emotion === "shocked" ? (
              <motion.ellipse
                cx="60"
                cy="88"
                rx={emotion === "shocked" ? 3.6 : 5}
                fill="#3a1612"
                stroke={lip}
                strokeWidth="1.4"
                initial={false}
                animate={talking && anim ? { ry: [0.8, 3.2, 1.4, 3.6, 1, 2.6, 0.8] } : { ry: 3.4 }}
                transition={talking ? { duration: 0.9, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
              />
            ) : (
              <motion.path
                initial={false}
                animate={{ d: MOUTHS[emotion] }}
                transition={{ type: "spring", stiffness: 220, damping: 18 }}
                stroke={lip}
                strokeWidth={has("lipstick") ? 2.6 : 1.8}
                strokeLinecap="round"
                fill="none"
              />
            )}

            {/* Facial hair and marks */}
            {has("stubble") && <path d="M37 72 Q40 96 60 95 Q80 96 83 72 Q80 90 60 92 Q40 90 37 72Z" fill="#2a2018" opacity="0.28" />}
            {has("beard") && <path d="M35 66 Q36 104 60 104 Q84 104 85 66 Q82 86 70 84 Q60 80 50 84 Q38 86 35 66Z" fill={traits.hair} />}
            {has("goatee") && <path d="M54 93 Q60 101 66 93 Q60 96 54 93Z" fill={traits.hair} />}
            {(has("mustache") || has("beard")) && (
              <path d="M50 82 Q55 78.5 60 81 Q65 78.5 70 82 Q65 84 60 82.5 Q55 84 50 82Z" fill={traits.hair} />
            )}
            {has("bushy-mustache") && <path d="M46 83 Q53 76 60 80 Q67 76 74 83 Q67 86 60 83 Q53 86 46 83Z" fill={traits.hair} />}
            {has("scar") && <path d="M75 52 L80 66" stroke="#a5615a" strokeWidth="1.3" strokeLinecap="round" />}
            {has("beauty-mark") && <circle cx="70" cy="80" r="0.9" fill="#2a1a14" />}

            {/* Sweat when rattled */}
            {(emotion === "nervous" || emotion === "shocked") && anim && (
              <motion.path
                d="M84 46 Q86 50 84 52 Q82 50 84 46Z"
                fill="#bfe3ff"
                initial={{ y: 0, opacity: 0 }}
                animate={{ y: [0, 10, 14], opacity: [0, 0.9, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 0.6 }}
              />
            )}
          </>
        )}

        {/* Hair (front) */}
        {!hat && (
          <g fill={hair}>
            {traits.hairStyle === "slick" && <path d="M33 60 Q32 29 60 29 Q88 29 87 60 Q82 42 62 40 Q42 41 33 60Z" />}
            {traits.hairStyle === "short" && <path d="M33 61 Q31 27 60 28 Q89 27 87 61 Q85 45 76 41 Q60 44 46 41 Q36 45 33 61Z" />}
            {traits.hairStyle === "messy" && (
              <path d="M33 62 Q28 34 40 30 L44 24 L50 30 L56 22 L62 29 L70 23 L74 31 L82 28 Q92 38 87 62 Q84 46 74 42 Q66 46 58 41 Q48 47 42 43 Q36 48 33 62Z" />
            )}
            {traits.hairStyle === "curly" &&
              [[38, 46], [42, 37], [50, 31], [60, 29], [70, 31], [78, 37], [82, 46], [35, 55], [85, 55]].map(([cx, cy]) => (
                <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="7" />
              ))}
            {traits.hairStyle === "bald" && (
              <>
                <path d="M34 66 Q33 54 38 50 Q38 58 37 66Z" />
                <path d="M86 66 Q87 54 82 50 Q82 58 83 66Z" />
              </>
            )}
            {traits.hairStyle === "waves" && <path d="M34 62 Q34 30 62 30 Q89 31 86 60 Q80 40 64 38 Q50 44 42 52 Q36 57 34 62Z" />}
            {traits.hairStyle === "bob" && <path d="M33 58 Q34 30 60 30 Q86 30 87 58 Q82 46 72 49 Q66 44 58 48 Q50 43 44 49 Q37 46 33 58Z" />}
            {traits.hairStyle === "bun" && <path d="M34 60 Q33 30 60 30 Q87 30 86 60 Q82 40 60 39 Q38 40 34 60Z" />}
            {!silhouette && traits.hairStyle !== "bald" && traits.hairStyle !== "curly" && (
              <path d="M46 35 Q58 31 72 35" stroke="#fff" strokeOpacity="0.18" strokeWidth="1.6" fill="none" />
            )}
          </g>
        )}
        {has("hairpin") && !silhouette && <path d="M70 33 L80 40" stroke="#b07a3a" strokeWidth="2.4" strokeLinecap="round" />}
        {traits.hairStyle === "bald" && !silhouette && <ellipse cx="52" cy="40" rx="8" ry="4" fill="#fff" opacity="0.18" />}

        {has("glasses") && !silhouette && (
          <g stroke="#2a2522" strokeWidth="1.4" fill="#cfe6ff" fillOpacity="0.12">
            <circle cx="48" cy="63" r="7" />
            <circle cx="72" cy="63" r="7" />
            <path d="M55 62 Q60 60 65 62" fill="none" />
          </g>
        )}

        {/* Hats */}
        {has("fedora") && (
          <g>
            <path d="M38 42 Q39 18 60 18 Q81 18 82 42Z" fill={silhouette ? hair : "#2a2724"} />
            <rect x="38.5" y="35" width="43" height="5" fill={silhouette ? hair : shade(accent, -0.3)} />
            <ellipse cx="60" cy="42" rx="34" ry="5.5" fill={silhouette ? hair : "#1d1b19"} />
            <path d="M52 20 Q60 26 68 20" stroke="#000" strokeOpacity="0.4" fill="none" />
          </g>
        )}
        {has("police-cap") && (
          <g>
            <path d="M34 44 Q34 22 60 22 Q86 22 86 44Z" fill={silhouette ? hair : "#1b2740"} />
            <rect x="34" y="40" width="52" height="5" fill={silhouette ? hair : "#0f1626"} />
            <path d="M36 45 Q60 54 84 45 Q60 49 36 45Z" fill={silhouette ? hair : "#0a0d14"} />
            {!silhouette && <path d="M60 28 L62 32 L66 32 L63 35 L64 39 L60 37 L56 39 L57 35 L54 32 L58 32Z" fill="#e0b84a" />}
          </g>
        )}
        {has("captain-cap") && (
          <g>
            <path d="M33 44 Q32 22 60 22 Q88 22 87 44Z" fill={silhouette ? hair : "#efece4"} />
            <rect x="33" y="38" width="54" height="7" fill={silhouette ? hair : "#141820"} />
            <path d="M35 45 Q60 55 85 45 Q60 50 35 45Z" fill={silhouette ? hair : "#0a0d14"} />
            {!silhouette && <circle cx="60" cy="41.5" r="3" fill="#e0b84a" />}
          </g>
        )}
        {has("flat-cap") && (
          <g>
            <path d="M33 46 Q34 25 62 25 Q90 27 88 43 Q97 47 80 48 Q58 50 33 46Z" fill={silhouette ? hair : "#5d5448"} />
            <path d="M40 34 Q60 30 82 36" stroke="#000" strokeOpacity="0.25" fill="none" />
          </g>
        )}

        {/* Rim light */}
        <g opacity={silhouette ? 0.8 : 0.35}>
          <ellipse cx="60" cy="62" rx="26" ry="31" fill={`url(#rim${uid})`} />
          <path d="M8 144 C12 112 34 100 60 100 C86 100 108 112 112 144Z" fill={`url(#rim${uid})`} />
        </g>
      </motion.g>
    </svg>
  );
}
