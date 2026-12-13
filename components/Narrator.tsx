"use client";
// Narration driver with always-on subtitles. Sound ON = speechSynthesis; OFF = timed subtitles.
import { useCallback, useEffect, useRef, useState } from "react";
import { listVoices, speak, stopSpeaking, type NarrationLine } from "@/lib/narrator";
import { useSound } from "@/lib/client/useSound";
import { storage } from "@/lib/client/storage";

/** English voices, refreshed when the browser finishes loading them. */
export function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    const load = () => setVoices(listVoices());
    load();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.addEventListener("voiceschanged", load);
      return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
    }
  }, []);
  return voices;
}

export function useNarration(lines: NarrationLine[], onDone: () => void) {
  const [sound] = useSound();
  const [idx, setIdx] = useState(-1);
  const [voice, setVoice] = useState<string | null>(() => (typeof window === "undefined" ? null : storage.get("mm:voice")));
  const run = useRef(0);

  const play = useCallback(
    async (from: number) => {
      const token = ++run.current;
      for (let i = from; i < lines.length; i++) {
        if (token !== run.current) return;
        setIdx(i);
        await speak(lines[i].text, { enabled: sound, voiceName: voice, rate: 0.9 });
        if (token !== run.current) return;
      }
      onDone();
    },
    [lines, sound, voice, onDone],
  );

  const stop = useCallback(() => {
    run.current++;
    stopSpeaking();
  }, []);

  useEffect(() => stop, [stop]);

  return {
    idx,
    start: () => play(0),
    next: () => {
      const n = idx + 1;
      stop();
      if (n >= lines.length) onDone();
      else void play(n);
    },
    skip: () => {
      stop();
      onDone();
    },
    voice,
    setVoice: (v: string) => {
      setVoice(v);
      storage.set("mm:voice", v);
    },
    sound,
  };
}
