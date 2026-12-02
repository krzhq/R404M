"use client";

import { useEffect, useRef, useState } from "react";
import { getCharacter } from "@/lib/characters";
import { playHintOpen, playSoftClose } from "@/lib/sound";
import { ChibiCanvas } from "@/components/ui/ChibiCanvas";

type Phase = "enter" | "open" | "wink" | "exit";

/**
 * "Call the teacher": Miss Aidana slides up from the bottom-right, holding her open
 * MacBook, and talks the student through a context-aware clue.
 */
export function HintOverlay({ hint, onClosed }: { hint: string; onClosed: () => void }) {
  const aidana = getCharacter("aidana");
  const [phase, setPhase] = useState<Phase>("enter");
  const [typed, setTyped] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // slide in + typewriter
  useEffect(() => {
    playHintOpen();
    const t = timers.current;
    t.push(setTimeout(() => setPhase("open"), 40));
    const id = setInterval(() => setTyped((n) => (n >= hint.length ? n : n + 1)), 24);
    return () => {
      clearInterval(id);
      t.forEach(clearTimeout);
    };
  }, [hint]);

  const close = () => {
    if (phase === "wink" || phase === "exit") return;
    playSoftClose();
    setTyped(hint.length);
    setPhase("wink");
    timers.current.push(setTimeout(() => setPhase("exit"), 650));
    timers.current.push(setTimeout(onClosed, 650 + 480));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape" || e.code === "Enter" || e.code === "Space") {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  const shown = phase === "open" || phase === "wink";
  const talking = phase === "open" && typed < hint.length;

  return (
    <div className="absolute inset-0 z-50 overflow-hidden" onClick={close}>
      {/* backdrop */}
      <div
        className="absolute inset-0 backdrop-blur-[3px] transition-opacity duration-500"
        style={{ background: "rgba(10, 12, 16, 0.85)", opacity: phase === "exit" ? 0 : phase === "enter" ? 0 : 1 }}
      />

      {/* Miss Aidana */}
      <div
        className="absolute bottom-0 right-[4%] transition-transform duration-[520ms] ease-[cubic-bezier(.2,.9,.25,1.15)]"
        style={{ transform: shown ? "translateY(0)" : "translateY(110%)" }}
      >
        <div className="pointer-events-none absolute bottom-6 left-1/2 h-40 w-72 -translate-x-1/2 rounded-full bg-[#F472B6]/25 blur-[70px]" />
        <ChibiCanvas
          character={aidana}
          width={360}
          height={450}
          scale={6.6}
          footY={440}
          facing={-1}
          laptopOpen
          talking={talking}
          wink={phase === "wink" || phase === "exit"}
          className="relative"
        />
      </div>

      {/* speech bubble */}
      <div
        className="absolute bottom-[300px] right-[calc(4%+300px)] w-[min(420px,calc(100vw-48px))] transition-all duration-500"
        style={{
          opacity: shown ? 1 : 0,
          transform: shown ? "translateY(0) scale(1)" : "translateY(16px) scale(.96)",
          transitionDelay: phase === "open" ? "180ms" : "0ms",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative rounded-2xl border border-[#F472B6] bg-[#1E2230] p-5 shadow-[0_30px_80px_-20px_rgba(244,114,182,0.45)]">
          {/* pointer triangle toward her head */}
          <div className="absolute -right-[9px] bottom-8 h-4 w-4 rotate-45 border-r border-t border-[#F472B6] bg-[#1E2230]" />
          <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#F9A8D4]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F472B6]" />
            Miss Aidana · Hint protocol
          </div>
          <p className="mt-3 min-h-[72px] text-[15.5px] leading-relaxed text-zinc-100">
            {hint.slice(0, typed)}
            {typed < hint.length && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-[#F472B6]" />}
          </p>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-[11.5px] text-zinc-500">−15s added to your squad time</span>
            <button
              onClick={close}
              className="rounded-xl border border-[#F472B6]/60 bg-[#F472B6]/10 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#F472B6]/25"
            >
              Got it, thanks!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
