"use client";
// Interactive crime-scene search: sweep a flashlight over the room and click spots to search them.
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { PublicClue, PublicRoom } from "@/lib/types";

type Result = { spotId: string; clues: PublicClue[] };

export default function RoomSearch({
  room,
  background,
  searched,
  foundClues,
  onSearch,
  onClose,
}: {
  room: PublicRoom;
  background: string;
  searched: string[]; // spot ids already searched in this room
  foundClues: PublicClue[];
  onSearch: (spotId: string) => Promise<PublicClue[] | null>;
  onClose: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [light, setLight] = useState({ x: 50, y: 50 });
  const [searching, setSearching] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const done = room.spots.filter((s) => searched.includes(s.id)).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const move = (e: React.PointerEvent) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r) return;
    setLight({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  const search = async (spotId: string) => {
    if (searching) return;
    setSearching(spotId);
    setResult(null);
    const [clues] = await Promise.all([onSearch(spotId), new Promise((r) => setTimeout(r, 900))]);
    setSearching(null);
    if (clues) setResult({ spotId, clues });
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal
        aria-label={`Search ${room.name}`}
        className="panel w-full max-w-5xl overflow-hidden rounded-3xl"
        initial={{ scale: 0.94, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 10 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex flex-wrap items-center gap-3 border-b border-gold/10 px-5 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl text-gold-soft">{room.name}</h2>
            <p className="text-sm text-cream-dim">{room.description}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="pill">
              {done}/{room.spots.length} searched
            </span>
            <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
              ✕ Close
            </button>
          </div>
        </header>

        <div
          ref={stage}
          onPointerMove={move}
          className="relative aspect-[16/9] w-full cursor-crosshair touch-none overflow-hidden bg-black"
        >
          <div className="absolute inset-0 scale-110 bg-cover bg-center blur-[2px]" style={{ backgroundImage: `url(${background})` }} />
          {/* Darkness with a flashlight hole that follows the pointer */}
          <div
            className="pointer-events-none absolute inset-0 transition-[background] duration-75"
            style={{
              background: `radial-gradient(circle at ${light.x}% ${light.y}%, rgba(255,236,190,0.12) 0%, rgba(0,0,0,0.25) 12%, rgba(0,0,0,0.88) 26%, rgba(0,0,0,0.94) 100%)`,
            }}
          />
          <p className="font-type pointer-events-none absolute left-4 top-3 text-xs text-cream-dim/80">
            Move your flashlight. Click a spot to search it.
          </p>

          {room.spots.map((s, i) => {
            const isSearched = searched.includes(s.id);
            const hasClue = foundClues.some((c) => c.room === room.id && c.spot === s.id);
            const near = Math.hypot(light.x - s.x, (light.y - s.y) * 0.56) < 16;
            return (
              <motion.button
                key={s.id}
                className="group absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${s.x}%`, top: `${s.y}%` }}
                onClick={() => search(s.id)}
                disabled={!!searching}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15 + i * 0.08, type: "spring", stiffness: 300, damping: 18 }}
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.9 }}
                aria-label={`Search ${s.name}${isSearched ? " (searched)" : ""}`}
              >
                <span className="relative flex h-11 w-11 items-center justify-center">
                  {!isSearched && (
                    <motion.span
                      className="absolute inset-0 rounded-full border-2 border-gold/70"
                      animate={{ scale: [1, 1.5], opacity: [0.7, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.3 }}
                    />
                  )}
                  <span
                    className={`relative flex h-9 w-9 items-center justify-center rounded-full border text-sm shadow-lg transition ${
                      isSearched
                        ? "border-cream/20 bg-black/70 text-cream-dim"
                        : `border-gold/80 bg-gold/20 text-gold-soft ${near ? "shadow-[0_0_24px_rgba(212,173,58,0.8)]" : ""}`
                    }`}
                  >
                    {searching === s.id ? (
                      <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}>
                        🔍
                      </motion.span>
                    ) : hasClue ? (
                      "📎"
                    ) : isSearched ? (
                      "✓"
                    ) : (
                      "🔍"
                    )}
                  </span>
                </span>
                <span
                  className={`font-type pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/80 px-2.5 py-0.5 text-[11px] transition ${
                    near || isSearched ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  } ${isSearched ? "text-cream-dim" : "text-cream"}`}
                >
                  {s.name}
                </span>
              </motion.button>
            );
          })}

          <AnimatePresence>
            {result && (
              <motion.div
                key={result.spotId}
                className="absolute inset-x-3 bottom-3 flex justify-center sm:inset-x-auto sm:right-4 sm:w-96"
                initial={{ opacity: 0, y: 30, rotateX: -60 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ type: "spring", stiffness: 240, damping: 20 }}
                style={{ transformPerspective: 800 }}
                onPointerMove={(e) => e.stopPropagation()}
              >
                {result.clues.length ? (
                  <div className="paper w-full rounded-2xl p-4">
                    <div className="font-type text-[11px] uppercase tracking-[0.25em] opacity-70">
                      Evidence · {room.spots.find((s) => s.id === result.spotId)?.name}
                    </div>
                    {result.clues.map((c) => (
                      <div key={c.id} className="mt-2">
                        <div className="font-display text-lg font-bold">📎 {c.name}</div>
                        <div className="font-type text-sm leading-snug">{c.text}</div>
                      </div>
                    ))}
                    <div className="font-type mt-2 text-[11px] opacity-60">Added to your notebook. Show it to a suspect to see how they react.</div>
                  </div>
                ) : (
                  <div className="w-full rounded-2xl border border-cream/10 bg-black/80 p-4 text-center">
                    <div className="font-display text-lg text-cream">Nothing here.</div>
                    <div className="font-type text-xs text-cream-dim">Just dust and shadows. Try somewhere else.</div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
