"use client";
// Animated toast stack for game events (evidence found, contradiction, secret cracked, errors).
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useMemo, useRef, useState } from "react";

export type ToastKind = "clue" | "contradiction" | "unlock" | "error" | "info";
export type Toast = { id: number; kind: ToastKind; text: string };

const STYLE: Record<ToastKind, { icon: string; cls: string }> = {
  clue: { icon: "📎", cls: "border-gold/50 bg-[#2a2310]/90 text-gold-soft" },
  contradiction: { icon: "⚠", cls: "border-blood-bright/70 bg-[#2a0d10]/92 text-[#ffd5d8]" },
  unlock: { icon: "🔓", cls: "border-emerald-400/50 bg-[#0e2219]/90 text-emerald-100" },
  error: { icon: "✕", cls: "border-red-400/50 bg-[#2a1212]/90 text-red-100" },
  info: { icon: "ℹ", cls: "border-cream/20 bg-ink-3/90 text-cream" },
};

export function useToasts() {
  const [items, setItems] = useState<Toast[]>([]);
  const next = useRef(1);
  const dismiss = useCallback((id: number) => setItems((xs) => xs.filter((t) => t.id !== id)), []);
  const push = useCallback(
    (kind: ToastKind, text: string) => {
      const id = next.current++;
      setItems((xs) => [...xs.slice(-3), { id, kind, text }]);
      setTimeout(() => dismiss(id), kind === "contradiction" ? 6500 : 4200);
    },
    [dismiss],
  );
  return useMemo(() => ({ items, push, dismiss }), [items, push, dismiss]);
}

export default function Toasts({ items, onDismiss }: { items: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[70] flex flex-col items-center gap-2 px-4" aria-live="polite">
      <AnimatePresence initial={false}>
        {items.map((t) => (
          <motion.button
            key={t.id}
            layout
            onClick={() => onDismiss(t.id)}
            initial={{ opacity: 0, y: -24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.95, transition: { duration: 0.2 } }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            className={`pointer-events-auto flex max-w-lg items-start gap-2.5 rounded-2xl border px-4 py-2.5 text-left text-sm shadow-2xl backdrop-blur-md ${STYLE[t.kind].cls}`}
          >
            <motion.span
              className="mt-px text-base"
              initial={{ rotate: -30, scale: 0.4 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 12, delay: 0.05 }}
            >
              {STYLE[t.kind].icon}
            </motion.span>
            <span className="leading-snug">{t.text}</span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
