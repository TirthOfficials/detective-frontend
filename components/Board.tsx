"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import type { GameState, PublicClue, PublicScenario } from "@/lib/types";
import Portrait from "./Portrait";
import ChatPanel from "./ChatPanel";
import Notebook from "./Notebook";
import SoundToggle from "./SoundToggle";
import RoomSearch from "./RoomSearch";

function Stat({ label, value, accent }: { label: string; value: React.ReactNode; accent?: string }) {
  return (
    <span className="pill">
      <span className="text-[11px] uppercase tracking-widest">{label}</span>
      <motion.b key={String(value)} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className={accent ?? "text-cream"}>
        {value}
      </motion.b>
    </span>
  );
}

export default function Board({
  pub,
  state,
  selected,
  onSelect,
  clues,
  totalClues,
  busy,
  notice,
  onAsk,
  onSearch,
  onReady,
}: {
  pub: PublicScenario;
  state: GameState;
  selected: string;
  onSelect: (id: string) => void;
  clues: PublicClue[];
  totalClues: number;
  busy: boolean;
  notice: string | null;
  onAsk: (q: string, clueId?: string) => void;
  onSearch: (roomId: string, spotId: string) => Promise<PublicClue[] | null>;
  onReady: () => void;
}) {
  const [roomOpen, setRoomOpen] = useState<string | null>(null);
  const totalLeft = Object.entries(state.questionsLeft)
    .filter(([id]) => !state.jailed.includes(id))
    .reduce((a, [, n]) => a + n, 0);
  const suspect = pub.suspects.find((s) => s.id === selected) ?? pub.suspects[0];
  const spots = state.spotsSearched ?? [];
  const openRoom = pub.rooms.find((r) => r.id === roomOpen);

  return (
    <div className="mx-auto max-w-[1500px] px-3 py-3 sm:px-4">
      <motion.header
        initial={{ y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="panel mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-4 py-2.5"
      >
        <Link href="/" className="font-display text-gradient-gold mr-2 text-xl font-bold transition hover:opacity-80">
          ‹ {pub.title}
        </Link>
        <Stat label="Round" value={state.round} />
        <Stat label="Questions" value={totalLeft} />
        <Stat label="Clues" value={`${clues.length}/${totalClues}`} accent="text-gold-soft" />
        <span className="pill" title="Suspects get more careful after each wrong accusation">
          <span className="text-[11px] uppercase tracking-widest">Guard</span>
          {[1, 2, 3].map((i) => (
            <motion.span
              key={i}
              className={`h-2 w-2 rounded-full ${i <= state.guard ? "bg-blood-bright" : "bg-cream/15"}`}
              animate={i <= state.guard ? { scale: [1, 1.3, 1] } : {}}
              transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </span>
        {state.contradictions.length > 0 && <Stat label="Contradictions" value={state.contradictions.length} accent="text-blood-bright" />}
        <div className="ml-auto flex gap-2">
          <SoundToggle />
          <button className="btn btn-blood" onClick={onReady}>
            Make an arrest ›
          </button>
        </div>
      </motion.header>

      <div className="grid gap-3 lg:grid-cols-[270px_minmax(0,1fr)_350px]">
        <div className="panel space-y-5 rounded-2xl p-3 lg:h-[calc(100vh-6.5rem)] lg:overflow-y-auto">
          <section>
            <h3 className="font-display mb-2 px-1 text-xs uppercase tracking-[0.25em] text-cream-dim">Suspects</h3>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5 lg:grid-cols-1">
              {pub.suspects.map((s, i) => {
                const jailed = state.jailed.includes(s.id);
                const active = s.id === selected;
                const left = state.questionsLeft[s.id] ?? 0;
                const last = (state.history[s.id] ?? []).filter((t) => t.role === "suspect").at(-1);
                return (
                  <motion.button
                    key={s.id}
                    onClick={() => onSelect(s.id)}
                    initial={{ x: -12, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: i * 0.05 }}
                    whileTap={{ scale: 0.97 }}
                    className={`relative flex items-center gap-2.5 rounded-xl p-1.5 text-left transition-colors ${active ? "" : "hover:bg-cream/5"}`}
                  >
                    {active && (
                      <motion.span
                        layoutId="suspect-active"
                        className="absolute inset-0 rounded-xl border border-gold/40 bg-gold/10"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      />
                    )}
                    <span className="relative">
                      <Portrait suspect={s} stress={state.stress[s.id]} size={42} active={active} jailed={jailed} emotion={last?.emotion} rounded="rounded-xl" />
                    </span>
                    <div className="relative min-w-0 flex-1">
                      <div className={`truncate text-sm ${active ? "text-gold-soft" : "text-cream"}`}>{s.name}</div>
                      {jailed ? (
                        <div className="font-type text-[11px] text-cream-dim">in a cell</div>
                      ) : (
                        <div className="mt-1 flex gap-1" aria-label={`${left} questions left`}>
                          {Array.from({ length: left }, (_, k) => (
                            <span key={k} className="h-1.5 w-3 rounded-full bg-gold/70" />
                          ))}
                          {left === 0 && <span className="font-type text-[11px] text-cream-dim">no questions left</span>}
                        </div>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>

          <section>
            <h3 className="font-display mb-2 px-1 text-xs uppercase tracking-[0.25em] text-cream-dim">Search the scene</h3>
            <div className="grid grid-cols-2 gap-2">
              {pub.rooms.map((r, i) => {
                const n = r.spots.filter((sp) => spots.includes(`${r.id}:${sp.id}`)).length;
                const done = n === r.spots.length || state.roomsInspected.includes(r.id);
                const found = clues.filter((c) => c.room === r.id).length;
                return (
                  <motion.button
                    key={r.id}
                    onClick={() => setRoomOpen(r.id)}
                    title={r.description}
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 + i * 0.05 }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    className={`relative overflow-hidden rounded-xl border p-2.5 text-left transition-colors ${
                      done ? "border-cream/10 bg-cream/[0.02]" : "border-gold/30 bg-gold/[0.04] hover:border-gold/70"
                    }`}
                  >
                    <div className={`font-display text-sm ${done ? "text-cream-dim" : "text-cream"}`}>{r.name}</div>
                    <div className="font-type mt-0.5 flex items-center justify-between text-[10px] text-cream-dim">
                      <span>{done ? "✓ searched" : n ? `${n}/${r.spots.length} spots` : "search"}</span>
                      {found > 0 && <span className="text-gold-soft">📎 {found}</span>}
                    </div>
                    <div className="absolute inset-x-0 bottom-0 h-0.5 bg-cream/5">
                      <motion.div className="h-full bg-gold/70" initial={false} animate={{ width: `${(n / r.spots.length) * 100}%` }} />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>
        </div>

        <ChatPanel pub={pub} state={state} suspect={suspect} clues={clues} busy={busy} notice={notice} onAsk={onAsk} />
        <Notebook pub={pub} state={state} clues={clues} totalClues={totalClues} />
      </div>

      <AnimatePresence>
        {openRoom && (
          <RoomSearch
            room={openRoom}
            background={pub.background}
            searched={openRoom.spots.filter((sp) => spots.includes(`${openRoom.id}:${sp.id}`)).map((sp) => sp.id)}
            foundClues={clues}
            onSearch={(spotId) => onSearch(openRoom.id, spotId)}
            onClose={() => setRoomOpen(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
