"use client";
// Game controller: holds the public GameState (persisted to localStorage) and drives the phases
// intro film → board ⇄ deliberation → (jail reveal film → next round)* → verdict.
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/client/api";
import { clearGame, loadGame, saveGame } from "@/lib/client/storage";
import { useSound } from "@/lib/client/useSound";
import { sfx } from "@/lib/client/sfx";
import { mergeClaims } from "@/lib/contradictions";
import { advanceRound, initialState, MAX_STRESS } from "@/lib/rules";
import { getPublicScenario } from "@/lib/publicScenarios";
import type { NarrationLine } from "@/lib/narrator";
import type { GameState, PublicClue } from "@/lib/types";
import Cinematic from "./Cinematic";
import Board from "./Board";
import Deliberation from "./Deliberation";
import Verdict from "./Verdict";
import PasscodeGate from "./PasscodeGate";
import Toasts, { useToasts } from "./Toasts";

export default function Game({ scenarioId }: { scenarioId: string }) {
  const pub = useMemo(() => getPublicScenario(scenarioId), [scenarioId]);
  const [state, setState] = useState<GameState | null>(null);
  const [selected, setSelected] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [needPass, setNeedPass] = useState(false);
  const [sound] = useSound();
  const toasts = useToasts();

  useEffect(() => {
    if (!pub) return;
    const saved = loadGame(pub.id);
    const s = saved && saved.scenarioId === pub.id && saved.clueCards ? saved : initialState(pub);
    // Hydrate from localStorage after mount (server render has no access to it).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(s);
    setSelected(pub.suspects.find((x) => !s.jailed.includes(x.id))?.id ?? pub.suspects[0].id);
  }, [pub]);

  const phase = state?.phase;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase]);

  const update = useCallback((fn: (s: GameState) => GameState) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      saveGame(next);
      return next;
    });
  }, []);

  const handleError = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) setNeedPass(true);
      else toasts.push("error", `Something went wrong (${e instanceof Error ? e.message : "error"}). Try again.`);
    },
    [toasts],
  );

  const introLines: NarrationLine[] = useMemo(
    () =>
      pub
        ? [
            ...pub.narration.intro.map((text, i) => ({ text, shot: pub.narration.shots?.[i] })),
            ...pub.suspects.map((s) => ({ text: s.story, speakerId: s.id, shot: { type: "closeup" as const } })),
            { text: pub.narration.detectiveEnters, shot: { type: "detective" as const } },
          ]
        : [],
    [pub],
  );

  const ask = useCallback(
    async (question: string, clueId?: string) => {
      if (!state || !pub) return;
      const sid = state.jailed.includes(selected)
        ? (pub.suspects.find((x) => !state.jailed.includes(x.id))?.id ?? selected)
        : selected;
      const snapshot = state;
      setBusy(true);
      setNotice(null);
      update((s) => ({
        ...s,
        history: { ...s.history, [sid]: [...(s.history[sid] ?? []), { role: "detective", text: question, clueId }] },
      }));
      try {
        const r = await api.ask(pub.id, sid, question, { ...snapshot, clueCards: [] }, clueId);
        const counted = r.mode !== "budget" && r.mode !== "error";
        update((s) => ({
          ...s,
          history: {
            ...s.history,
            [sid]: [...(s.history[sid] ?? []), { role: "suspect", text: r.reply, action: r.action, emotion: r.emotion, unlocked: r.unlockedNow }],
          },
          stress: { ...s.stress, [sid]: Math.min(MAX_STRESS, r.stress) },
          told: { ...s.told, [sid]: [...new Set([...(s.told[sid] ?? []), ...r.factsToldIds])] },
          presented: clueId ? { ...s.presented, [sid]: [...new Set([...(s.presented[sid] ?? []), clueId])] } : s.presented,
          claims: mergeClaims(s.claims, r.newClaims),
          contradictions: [...s.contradictions, ...r.newContradictions],
          questionsLeft: counted ? { ...s.questionsLeft, [sid]: Math.max(0, (s.questionsLeft[sid] ?? 0) - 1) } : s.questionsLeft,
          questionsUsed: counted ? s.questionsUsed + 1 : s.questionsUsed,
          askedThisRound: counted ? [...s.askedThisRound, question] : s.askedThisRound,
        }));
        if (r.notice) setNotice(r.notice);
        const name = pub.suspects.find((x) => x.id === sid)?.short ?? "They";
        if (r.unlockedNow) toasts.push("unlock", `${name} cracked. A secret just came out.`);
        for (const c of r.newContradictions) toasts.push("contradiction", `Contradiction: ${c.a.label} vs. ${c.b.label}`);
        if (r.newContradictions.length) void sfx.sting(sound);
        else if (r.unlockedNow) void sfx.clue(sound);
      } catch (e) {
        update((s) => ({ ...s, history: { ...s.history, [sid]: snapshot.history[sid] ?? [] } }));
        handleError(e);
      } finally {
        setBusy(false);
      }
    },
    [state, pub, selected, update, sound, handleError, toasts],
  );

  /** Searches one spot in a room. Returns the clues hidden there (empty = nothing). */
  const search = useCallback(
    async (roomId: string, spotId: string): Promise<PublicClue[] | null> => {
      if (!state || !pub) return null;
      try {
        const r = await api.inspect(pub.id, roomId, spotId, { ...state, clueCards: [] });
        const isNew = r.clues.some((c) => !state.cluesFound.includes(c.id));
        update((s) => {
          const spotsSearched = [...new Set([...(s.spotsSearched ?? []), `${roomId}:${spotId}`])];
          const room = pub.rooms.find((x) => x.id === roomId)!;
          const roomDone = room.spots.every((sp) => spotsSearched.includes(`${roomId}:${sp.id}`));
          return {
            ...s,
            spotsSearched,
            roomsInspected: roomDone ? [...new Set([...s.roomsInspected, roomId])] : s.roomsInspected,
            cluesFound: [...new Set([...s.cluesFound, ...r.clues.map((c) => c.id)])],
            clueCards: [...s.clueCards, ...r.clues.filter((c) => !s.clueCards.some((x) => x.id === c.id))],
            claims: mergeClaims(s.claims, r.newClaims),
            contradictions: [...s.contradictions, ...r.newContradictions],
          };
        });
        for (const c of r.clues) if (!state.cluesFound.includes(c.id)) toasts.push("clue", `Evidence found: ${c.name}`);
        for (const c of r.newContradictions) toasts.push("contradiction", `Contradiction: ${c.a.label} vs. ${c.b.label}`);
        if (r.newContradictions.length) void sfx.sting(sound);
        else if (isNew) void sfx.clue(sound);
        return r.clues;
      } catch (e) {
        handleError(e);
        return null;
      }
    },
    [state, pub, update, sound, handleError, toasts],
  );

  const accuse = useCallback(
    async (suspectId: string, evidence: string[]) => {
      if (!state || !pub) return;
      setBusy(true);
      try {
        const r = await api.accuse(pub.id, suspectId, evidence, { ...state, clueCards: [] });
        if (r.correct) {
          update((s) => ({ ...s, phase: "verdict", solved: true, verdict: { ...r.reveal, won: true } }));
        } else {
          update((s) => ({
            ...s,
            phase: "reveal",
            jailReveal: { suspectId: r.jailedId, text: r.jailedReveal, final: !r.nextRound },
            verdict: r.reveal ? { ...r.reveal, won: false } : null,
          }));
        }
      } catch (e) {
        handleError(e);
      } finally {
        setBusy(false);
      }
    },
    [state, pub, update, handleError],
  );

  if (!pub) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="font-display text-2xl">No such case file.</p>
        <Link className="btn" href="/">Back</Link>
      </div>
    );
  }
  if (!state) return null;
  if (needPass) return <PasscodeGate onOk={() => setNeedPass(false)} />;

  let screen: React.ReactNode;
  if (state.phase === "intro") {
    screen = (
      <Cinematic
        title={pub.title}
        kicker={`The Case Files presents · ${pub.year}`}
        background={pub.background}
        atmosphere={pub.atmosphere}
        lines={introLines}
        suspects={pub.suspects}
        onDone={() => update((s) => ({ ...s, phase: "board" }))}
      />
    );
  } else if (state.phase === "reveal" && state.jailReveal) {
    const j = state.jailReveal;
    const jailedSuspect = pub.suspects.find((s) => s.id === j.suspectId)!;
    const lines: NarrationLine[] = [
      { text: `${jailedSuspect.name} is led away in handcuffs.`, speakerId: j.suspectId, emotion: "shocked" },
      { text: j.text, speakerId: j.suspectId, emotion: "sad" },
      j.final
        ? { text: "Only one suspect is left standing. And that one is the killer.", shot: { type: "title" } }
        : { text: `Round ${state.round + 1} begins. The others saw what you did. They're being more careful now.`, shot: { type: "title" } },
    ];
    screen = (
      <Cinematic
        key={`jail-${j.suspectId}`}
        title="Wrong arrest."
        kicker={`Round ${state.round} · ${pub.title}`}
        background={pub.background}
        atmosphere={pub.atmosphere}
        lines={lines}
        suspects={pub.suspects}
        startLabel="Hear what happened"
        onDone={() =>
          update((s) => {
            const next = advanceRound(s, j.suspectId);
            if (j.final && s.verdict) return { ...next, round: s.round, phase: "verdict", jailReveal: null };
            return { ...next, jailReveal: null };
          })
        }
      />
    );
  } else if (state.phase === "verdict" && state.verdict) {
    screen = (
      <Verdict
        pub={pub}
        state={state}
        verdict={state.verdict}
        onReplay={() => {
          clearGame(pub.id);
          const s = initialState(pub);
          saveGame(s);
          setState(s);
          setSelected(pub.suspects[0].id);
        }}
      />
    );
  } else if (state.phase === "deliberation") {
    screen = (
      <Deliberation
        pub={pub}
        state={state}
        clues={state.clueCards}
        busy={busy}
        onBack={() => update((s) => ({ ...s, phase: "board" }))}
        onAccuse={accuse}
      />
    );
  } else {
    screen = (
      <Board
        pub={pub}
        state={state}
        selected={state.jailed.includes(selected) ? pub.suspects.find((x) => !state.jailed.includes(x.id))!.id : selected}
        onSelect={(id) => {
          setSelected(id);
          setNotice(null);
        }}
        clues={state.clueCards}
        totalClues={pub.clueCount}
        busy={busy}
        notice={notice}
        onAsk={ask}
        onSearch={search}
        onReady={() => update((s) => ({ ...s, phase: "deliberation" }))}
      />
    );
  }

  return (
    <>
      {screen}
      <Toasts items={toasts.items} onDismiss={toasts.dismiss} />
    </>
  );
}
