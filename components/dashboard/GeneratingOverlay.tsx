"use client";

import { useEffect, useState } from "react";
import { LESSON } from "@/lib/lesson";
import { CHARACTERS } from "@/lib/characters";
import { IconCheck } from "@/components/ui/Icons";
import { ChibiCanvas } from "@/components/ui/ChibiCanvas";

const STEPS = [
  { label: "AI analyzing presentation…", sub: `${LESSON.slides} slides · ${LESSON.words} words read`, ms: 1500 },
  { label: "Extracting vocabulary…", sub: "9 idioms · level B2 · example sentences", ms: 1700 },
  { label: "Writing puzzles & distractors…", sub: "3 terminals · 9 questions · 36 answer options", ms: 1300 },
  { label: "Generating Room 404…", sub: "Archive → Server Matrix → Command Core", ms: 1500 },
];
const TOTAL = STEPS.reduce((a, s) => a + s.ms, 0);

export function GeneratingOverlay({ onDone }: { onDone: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  const [ready, setReady] = useState(false);
  const [joined, setJoined] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const e = now - start;
      setElapsed(Math.min(e, TOTAL));
      if (e < TOTAL) raf = requestAnimationFrame(tick);
      else setReady(true);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // lobby reveal: students join one by one, then we move to character select
  useEffect(() => {
    if (!ready) return;
    const ids = CHARACTERS.map((_, i) => setTimeout(() => setJoined(i + 1), 450 + i * 280));
    ids.push(setTimeout(onDone, 450 + CHARACTERS.length * 280 + 1500));
    return () => ids.forEach(clearTimeout);
  }, [ready, onDone]);

  let acc = 0;
  const active = STEPS.findIndex((s) => (acc += s.ms) > elapsed);
  const current = active === -1 ? STEPS.length : active;
  const pct = Math.round((elapsed / TOTAL) * 100);
  const vocabShown = current >= 1 ? Math.min(LESSON.vocabulary.length, Math.floor((elapsed - STEPS[0].ms) / 240) + 1) : 0;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink-950/70 p-6 backdrop-blur-md animate-fade-in">
      <div className="glass-strong w-full max-w-[560px] animate-scale-in rounded-3xl p-8 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.8)]">
        {!ready ? (
          <>
            <div className="flex items-center gap-4">
              <div className="relative h-12 w-12">
                <div className="absolute inset-0 animate-spin-slow rounded-full bg-[conic-gradient(from_0deg,#4ADE80,#A78BFA,#4ADE80)] opacity-90 blur-[1px]" />
                <div className="absolute inset-[3px] rounded-full bg-ink-800" />
                <div className="absolute inset-[14px] animate-pulse rounded-full bg-gradient-to-br from-mint to-lavender" />
              </div>
              <div>
                <div className="text-[17px] font-semibold tracking-tight">Building your escape room</div>
                <div className="mt-0.5 font-mono text-[12px] text-zinc-500">{LESSON.file}</div>
              </div>
              <div className="ml-auto font-mono text-[13px] tabular-nums text-zinc-300">{pct}%</div>
            </div>

            <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-mint via-lavender to-mint bg-[length:200%_100%] animate-shimmer"
                style={{ width: `${pct}%` }}
              />
            </div>

            <ul className="mt-7 space-y-4">
              {STEPS.map((s, i) => {
                const done = i < current;
                const on = i === current;
                return (
                  <li key={s.label} className={`flex gap-3.5 transition ${i > current ? "opacity-35" : "opacity-100"}`}>
                    <div
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                        done ? "border-mint bg-mint text-ink-900" : on ? "border-lavender" : "border-white/15"
                      }`}
                    >
                      {done ? <IconCheck width={12} height={12} strokeWidth={3} /> : on ? <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lavender" /> : null}
                    </div>
                    <div className="min-w-0">
                      <div className={`text-[14px] ${on ? "text-white" : "text-zinc-300"}`}>{s.label}</div>
                      <div className="mt-0.5 text-[12px] text-zinc-500">{s.sub}</div>
                      {i === 1 && vocabShown > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {LESSON.vocabulary.slice(0, vocabShown).map((v) => (
                            <span key={v} className="animate-fade-up rounded-lg border border-mint/25 bg-mint/[0.08] px-2 py-1 text-[11.5px] text-mint-soft">
                              {v}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <div className="animate-fade-up py-2 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-mint/15 text-mint ring-1 ring-mint/30">
              <IconCheck width={22} height={22} strokeWidth={2.4} />
            </div>
            <div className="mt-4 text-[22px] font-semibold tracking-tight">Room 404 is ready</div>
            <p className="mt-1 text-[13.5px] text-zinc-400">Students join with this lobby code</p>

            <div className="mx-auto mt-6 w-fit rounded-3xl border border-white/10 bg-white/[0.04] px-8 py-5">
              <div className="font-mono text-[11px] uppercase tracking-[0.24em] text-zinc-500">Lobby</div>
              <div className="mt-1 font-mono text-[44px] font-semibold leading-none tracking-[0.16em] text-gradient">
                {LESSON.lobbyCode}
              </div>
            </div>

            <div className="mt-6 flex justify-center -space-x-2">
              {CHARACTERS.map((c, i) => (
                <div
                  key={c.id}
                  className={`h-11 w-11 overflow-hidden rounded-full border-2 border-ink-800 bg-ink-700 transition duration-300 ${
                    i < joined ? "scale-100 opacity-100" : "scale-75 opacity-0"
                  }`}
                >
                  <ChibiCanvas character={c} width={44} height={44} scale={1.15} footY={72} shadow={false} />
                </div>
              ))}
            </div>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[13px]">
              <span className={`h-2 w-2 rounded-full ${joined === CHARACTERS.length ? "bg-mint" : "animate-pulse bg-lavender"}`} />
              <span className="font-mono tabular-nums text-white">
                {joined}/{CHARACTERS.length}
              </span>
              <span className="text-zinc-400">{joined === CHARACTERS.length ? "connected · opening lobby…" : "students joining…"}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
