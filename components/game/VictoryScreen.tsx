"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CHARACTERS } from "@/lib/characters";
import { ALL_QUESTIONS, ROOM_SETS } from "@/lib/lesson";
import { ChibiCanvas } from "@/components/ui/ChibiCanvas";
import { IconCheck, IconRefresh } from "@/components/ui/Icons";
import { ShareCardModal } from "./ShareCardModal";

interface Props {
  seconds: number;
  mistakes: number;
  leaderId: string;
}

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function VictoryScreen({ seconds, mistakes, leaderId }: Props) {
  const score = Math.max(60, 100 - mistakes * 5);
  const grade = score >= 97 ? "A+" : score >= 90 ? "A" : score >= 80 ? "B" : "C";
  const leader = CHARACTERS.find((c) => c.id === leaderId) ?? CHARACTERS[0];
  const [sharing, setSharing] = useState(false);
  const cardData = useMemo(
    () => ({ leaderId, time: fmt(seconds), score, grade, idioms: ALL_QUESTIONS.length }),
    [leaderId, seconds, score, grade],
  );
  const squad = [leader, ...CHARACTERS.filter((c) => c.id !== leader.id)];

  const confetti = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 14) * 0.18,
        dur: 3.2 + ((i * 13) % 10) / 4,
        color: ["#4ADE80", "#A78BFA", "#FB7185", "#FDE68A", "#7DD3FC"][i % 5],
        size: 6 + (i % 4) * 2,
        round: i % 3 === 0,
      })),
    [],
  );

  const R = 54;
  const C = 2 * Math.PI * R;

  return (
    <div className="absolute inset-0 z-40 grid place-items-center overflow-hidden bg-ink-950/70 p-6 backdrop-blur-md animate-fade-in">
      {confetti.map((c, i) => (
        <span
          key={i}
          className="pointer-events-none absolute top-0 animate-confetti"
          style={{
            left: `${c.left}%`,
            width: c.size,
            height: c.round ? c.size : c.size * 0.45,
            background: c.color,
            borderRadius: c.round ? 999 : 2,
            animationDelay: `${c.delay}s`,
            animationDuration: `${c.dur}s`,
          }}
        />
      ))}

      <div className="glass-strong relative max-h-full w-full max-w-[680px] overflow-y-auto animate-scale-in overflow-hidden rounded-[28px] p-8 text-center shadow-[0_50px_140px_-30px_rgba(74,222,128,0.35)]">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full bg-mint/20 blur-[90px]" />

        <div className="relative font-mono text-[12px] uppercase tracking-[0.2em] text-mint">Mission complete</div>
        <h2 className="relative mt-2 text-[30px] font-semibold tracking-tight">Room 404 cleared</h2>
        <p className="relative mt-1 text-[14px] text-zinc-400">9 idioms, 3 terminals, one squad. Everyone escaped together.</p>

        <div className="relative mx-auto mt-7 flex w-fit items-center gap-7">
          <div className="relative h-[132px] w-[132px]">
            <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90">
              <defs>
                <linearGradient id="ring" x1="0" x2="1">
                  <stop offset="0" stopColor="#4ADE80" />
                  <stop offset="1" stopColor="#A78BFA" />
                </linearGradient>
              </defs>
              <circle cx="66" cy="66" r={R} stroke="rgba(255,255,255,0.08)" strokeWidth="10" fill="none" />
              <circle
                cx="66" cy="66" r={R} stroke="url(#ring)" strokeWidth="10" fill="none" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C * (1 - score / 100)}
                style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(.2,.8,.2,1)" }}
              />
            </svg>
            <div className="absolute inset-0 grid place-items-center">
              <div>
                <div className="text-[30px] font-semibold leading-none tabular-nums">{score}</div>
                <div className="mt-1 text-[11.5px] text-zinc-500">/ 100</div>
              </div>
            </div>
          </div>
          <div className="text-left">
            <div className="text-[64px] font-semibold leading-none tracking-tight text-gradient">{grade}</div>
            <div className="mt-2 text-[13px] text-zinc-400">
              Time <span className="font-mono text-zinc-200">{fmt(seconds)}</span>
            </div>
            <div className="text-[13px] text-zinc-400">
              Accuracy <span className="font-mono text-zinc-200">{Math.round((ALL_QUESTIONS.length / (ALL_QUESTIONS.length + mistakes)) * 100)}%</span>
            </div>
          </div>
        </div>

        <div className="relative mt-6 flex justify-center -space-x-3">
          {squad.map((c) => (
            <div key={c.id} className="h-14 w-14 overflow-hidden rounded-full border-2 border-ink-800 bg-ink-700">
              <ChibiCanvas character={c} width={56} height={56} scale={1.45} footY={92} shadow={false} />
            </div>
          ))}
        </div>

        <div className="relative mt-7 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 text-left">
          <div className="flex items-center justify-between text-[12px] font-medium text-zinc-500">
            <span>Idioms mastered</span>
            <span className="font-mono text-mint">{ALL_QUESTIONS.length}/{ALL_QUESTIONS.length}</span>
          </div>
          <div className="mt-3 space-y-2.5">
            {ROOM_SETS.map((r) => (
              <div key={r.room} className="flex flex-wrap items-center gap-1.5">
                <span className="w-full text-[11px] uppercase tracking-[0.12em] text-zinc-500">{r.room}</span>
                {r.questions.map((q) => (
                  <span
                    key={q.idiom}
                    title={q.meaning}
                    className="flex items-center gap-1.5 rounded-lg border border-mint/20 bg-mint/[0.07] px-2 py-1 text-[12px] text-zinc-100"
                  >
                    <IconCheck width={11} height={11} strokeWidth={3} className="text-mint" />
                    {q.idiom}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={() => setSharing(true)}
          className="relative mt-6 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#F472B6] via-lavender to-mint px-5 py-3.5 text-[14.5px] font-semibold text-ink-900 shadow-[0_14px_44px_-12px_rgba(244,114,182,0.75)] transition hover:brightness-110"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v12" />
            <path d="m7 8 5-5 5 5" />
            <path d="M5 13v5a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-5" />
          </svg>
          Share to Stories
        </button>

        <div className="relative mt-3 flex justify-center gap-3">
          <Link href="/" className="rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-[13.5px] font-medium text-zinc-200 transition hover:bg-white/[0.08]">
            Teacher dashboard
          </Link>
          <a href={`/play?leader=${leaderId}`} className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-[13.5px] font-semibold text-ink-900 transition hover:bg-zinc-200">
            <IconRefresh width={15} height={15} /> Play again
          </a>
        </div>
      </div>
      {sharing && <ShareCardModal data={cardData} onClose={() => setSharing(false)} />}
    </div>
  );
}
