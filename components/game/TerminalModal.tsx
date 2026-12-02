"use client";

import { useEffect, useRef, useState } from "react";
import type { RoomSet } from "@/lib/lesson";
import { playCorrect, playWrong } from "@/lib/sound";
import { IconCheck, IconLock, IconTerminal } from "@/components/ui/Icons";
import { HintOverlay } from "./HintOverlay";

interface Props {
  set: RoomSet;
  accent: string;
  /** index of the first unanswered question (progress is kept if the player steps away) */
  startAt: number;
  onProgress: (answered: number) => void;
  onComplete: () => void;
  onWrong: () => void;
  onClose: () => void;
  /** player called Miss Aidana (costs 15s) */
  onHint: () => void;
}

const LETTERS = ["A", "B", "C", "D"];
const STEP_MS = 1500;
const DONE_MS = 1700;

export function TerminalModal({ set, accent, startAt, onProgress, onComplete, onWrong, onClose, onHint }: Props) {
  const total = set.questions.length;
  const [idx, setIdx] = useState(startAt);
  const [picked, setPicked] = useState<number | null>(null);
  const [shake, setShake] = useState(0);
  const [granted, setGranted] = useState(false);
  const [allDone, setAllDone] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const q = set.questions[idx];

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const callTeacher = () => {
    if (granted || hintOpen) return;
    onHint();
    setHintOpen(true);
  };

  const choose = (i: number) => {
    if (granted || hintOpen) return;
    setPicked(i);
    if (i === q.answer) {
      setGranted(true);
      playCorrect();
      onProgress(idx + 1);
      if (idx + 1 < total) {
        timers.current.push(
          setTimeout(() => {
            setIdx(idx + 1);
            setPicked(null);
            setGranted(false);
          }, STEP_MS),
        );
      } else {
        timers.current.push(setTimeout(() => setAllDone(true), 700));
        timers.current.push(setTimeout(onComplete, 700 + DONE_MS));
      }
    } else {
      playWrong();
      onWrong();
      setShake((s) => s + 1);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hintOpen) return;
      if (e.code === "KeyH" && !e.repeat) return callTeacher();
      if (e.code === "Escape" && !granted) onClose();
      const map: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyB: 1, KeyC: 2, KeyD: 3 };
      if (e.code in map && !e.repeat) choose(map[e.code]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const solvedCount = idx + (granted ? 1 : 0);
  const color = allDone ? "#4ADE80" : accent;
  const wrongPick = picked !== null && picked !== q.answer && !granted;
  const tight = /^[,.!?;:]/.test(q.after);

  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-ink-950/55 p-6 backdrop-blur-[6px] animate-fade-in">
      <div
        key={shake}
        className={`glass-strong relative w-full max-w-[640px] overflow-hidden rounded-3xl ${shake ? "animate-shake" : "animate-scale-in"}`}
        style={{ boxShadow: `0 40px 120px -40px ${granted ? "#4ADE80" : accent}` }}
      >
        <div className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }} />

        {/* header */}
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-6 py-4">
          <div className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: `${accent}22`, color: accent }}>
            <IconTerminal width={16} height={16} />
          </div>
          <div className="min-w-0">
            <div className="font-mono text-[12px] uppercase tracking-[0.14em] text-zinc-300">
              {set.terminal} · {set.room}
            </div>
            <div className="text-[11.5px] text-zinc-500">{set.theme}</div>
          </div>
          <div
            className={`ml-auto flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[11px] ${
              allDone ? "bg-mint/15 text-mint" : "bg-rose/10 text-rose"
            }`}
          >
            {allDone ? <IconCheck width={12} height={12} strokeWidth={3} /> : <IconLock width={12} height={12} />}
            {allDone ? "DOOR UNLOCKED" : `LOCKS ${solvedCount}/${total}`}
          </div>
        </div>

        {allDone ? (
          <div className="animate-fade-up px-6 py-12 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-mint/15 text-mint ring-1 ring-mint/40 shadow-[0_0_60px_-10px_rgba(74,222,128,0.8)]">
              <IconCheck width={30} height={30} strokeWidth={2.6} />
            </div>
            <div className="mt-5 font-mono text-[12px] uppercase tracking-[0.2em] text-mint">Streak complete · {total}/{total}</div>
            <div className="mt-2 text-[22px] font-semibold tracking-tight">Blast door opening…</div>
            <div className="mt-5 flex flex-wrap justify-center gap-1.5">
              {set.questions.map((qq) => (
                <span key={qq.idiom} className="rounded-lg border border-mint/25 bg-mint/[0.08] px-2.5 py-1 text-[12px] text-mint-soft">
                  {qq.idiom}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="px-6 pb-6 pt-5">
            {/* streak indicator */}
            <div className="flex items-center gap-3">
              <div className="font-mono text-[12px] font-medium uppercase tracking-[0.12em]" style={{ color: accent }}>
                Question {idx + 1} of {total}
              </div>
              <div className="flex flex-1 gap-1.5">
                {set.questions.map((_, i) => (
                  <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: i < solvedCount ? "100%" : i === idx ? "35%" : "0%",
                        background: i < solvedCount ? "#4ADE80" : accent,
                        opacity: i < solvedCount ? 1 : 0.7,
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div key={idx} className="animate-fade-up">
              <div className="mt-5 text-[12.5px] font-medium text-zinc-500">Complete the sentence with the right idiom</div>
              <p className="mt-3 text-[20px] font-medium leading-[1.6] tracking-tight text-zinc-100">
                {q.before}{" "}
                <span
                  className={`inline-block min-w-[150px] rounded-lg border-b-2 px-2 text-center transition ${
                    granted ? "border-mint bg-mint/10 text-mint" : "border-white/25 bg-white/[0.04] text-zinc-500"
                  }`}
                >
                  {granted ? q.options[q.answer] : "______"}
                </span>
                {tight ? "" : " "}
                {q.after}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {q.options.map((o, i) => {
                  const isRight = granted && i === q.answer;
                  const isWrong = wrongPick && picked === i;
                  return (
                    <button
                      key={o}
                      onClick={() => choose(i)}
                      className={`group flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-[14.5px] transition ${
                        isRight
                          ? "border-mint/60 bg-mint/15 text-white"
                          : isWrong
                            ? "border-rose/60 bg-rose/10 text-white"
                            : granted
                              ? "border-white/[0.06] bg-white/[0.02] text-zinc-500"
                              : "border-white/[0.09] bg-white/[0.03] text-zinc-200 hover:border-white/25 hover:bg-white/[0.06]"
                      }`}
                    >
                      <span
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg font-mono text-[12px] font-semibold ${
                          isRight ? "bg-mint text-ink-900" : isWrong ? "bg-rose text-ink-900" : "bg-white/[0.07] text-zinc-400"
                        }`}
                      >
                        {isRight ? <IconCheck width={14} height={14} strokeWidth={3} /> : LETTERS[i]}
                      </span>
                      {o}
                    </button>
                  );
                })}
              </div>

              {!granted && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={callTeacher}
                    className="group flex items-center gap-2 rounded-xl border border-[#F472B6]/55 bg-gradient-to-r from-[#F472B6]/[0.08] to-lavender/[0.08] px-3.5 py-2 text-[12.5px] font-medium text-zinc-200 transition hover:border-[#F472B6] hover:from-[#F472B6]/20 hover:to-lavender/20 hover:text-white"
                  >
                    <span className="transition group-hover:scale-110">💡</span>
                    Call Miss Aidana
                    <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-[#F9A8D4]">−15s</span>
                  </button>
                </div>
              )}

              <div className="mt-4 min-h-[58px]">
                {granted ? (
                  <div className="animate-fade-up rounded-2xl border border-mint/25 bg-mint/[0.07] px-4 py-3">
                    <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-mint">
                      Lock {idx + 1} bypassed{idx + 1 < total ? " · next question…" : ""}
                    </div>
                    <div className="mt-1 text-[13.5px] text-zinc-200">
                      <span className="font-semibold text-white">{q.idiom}</span> — {q.meaning}
                    </div>
                  </div>
                ) : wrongPick ? (
                  <div className="animate-fade-up rounded-2xl border border-rose/25 bg-rose/[0.07] px-4 py-3 text-[13.5px] text-rose">
                    Access denied — that idiom doesn’t fit. Try again.
                  </div>
                ) : (
                  <div className="flex items-center gap-2 pt-3 text-[12px] text-zinc-500">
                    <span className="kbd">1</span>–<span className="kbd">4</span> to answer
                    <span className="mx-2 text-zinc-700">·</span>
                    <span className="kbd">H</span> hint
                    <span className="mx-2 text-zinc-700">·</span>
                    <span className="kbd">Esc</span> to step away
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      {hintOpen && <HintOverlay key={idx} hint={q.hint} onClosed={() => setHintOpen(false)} />}
    </div>
  );
}
