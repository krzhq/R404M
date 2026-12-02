"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CHARACTERS } from "@/lib/characters";
import { LESSON } from "@/lib/lesson";
import { Logo } from "@/components/ui/Logo";
import { ChibiCanvas } from "@/components/ui/ChibiCanvas";
import { IconArrow, IconClock, IconDoor } from "@/components/ui/Icons";

export function SelectScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const chosen = CHARACTERS.find((c) => c.id === selected);

  useEffect(() => {
    router.prefetch("/play");
  }, [router]);

  const start = () => selected && router.push(`/play?leader=${selected}`);

  return (
    <div className="bg-app relative min-h-screen overflow-hidden">
      <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />

      <header className="relative mx-auto flex max-w-[1180px] items-center gap-4 px-6 py-6 lg:px-10">
        <Logo />
        <div className="ml-auto flex items-center gap-2">
          <div className="glass flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px]">
            <span className="text-zinc-500">Lobby</span>
            <span className="font-mono font-semibold tracking-wider text-white">{LESSON.lobbyCode}</span>
          </div>
          <div className="glass flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] text-zinc-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" />
            6 / 6 connected
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-[1180px] px-6 pb-36 lg:px-10">
        <div className="animate-fade-up">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-zinc-500">
            <span className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">{LESSON.topic}</span>
            <span className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
              <IconDoor width={13} height={13} /> 3 rooms
            </span>
            <span className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
              <IconClock width={13} height={13} /> ~6 min
            </span>
          </div>
          <h1 className="mt-4 text-[34px] font-semibold tracking-tight">Choose your leader</h1>
          <p className="mt-1.5 text-[14.5px] text-zinc-400">The leader steers the squad. Everyone else joins the train.</p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CHARACTERS.map((c, i) => {
            const on = selected === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setSelected(c.id)}
                onDoubleClick={() => router.push(`/play?leader=${c.id}`)}
                className={`group relative animate-fade-up overflow-hidden rounded-3xl p-px text-left transition duration-300 ${
                  on ? "scale-[1.015]" : "hover:-translate-y-0.5"
                }`}
                style={{
                  animationDelay: `${80 + i * 60}ms`,
                  background: on
                    ? `linear-gradient(140deg, ${c.accent}, rgba(167,139,250,0.5))`
                    : c.special
                      ? "linear-gradient(140deg, rgba(240,180,164,0.55), rgba(255,255,255,0.06) 45%)"
                      : "rgba(255,255,255,0.08)",
                  boxShadow: on ? `0 20px 60px -20px ${c.accent}` : undefined,
                }}
              >
                <div className="relative h-full rounded-[23px] bg-ink-800/95 p-5">
                  <div
                    className="pointer-events-none absolute inset-x-6 top-6 h-40 rounded-full opacity-40 blur-[60px] transition group-hover:opacity-60"
                    style={{ background: c.accent }}
                  />
                  <div className="relative flex items-start justify-between">
                    <span className="font-mono text-[11px] text-zinc-500">0{i + 1}</span>
                    {c.special ? (
                      <span className="rounded-lg border border-[#F0B4A4]/40 bg-[#F0B4A4]/10 px-2 py-1 text-[10.5px] font-medium text-[#F6CFC4]">
                        Teacher skin
                      </span>
                    ) : (
                      <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[10.5px] text-zinc-400">Student</span>
                    )}
                  </div>

                  <div className="relative -mt-2 flex justify-center">
                    <ChibiCanvas character={c} width={200} height={200} scale={2.85} footY={190} />
                  </div>

                  <div className="relative mt-1 flex items-end justify-between gap-3">
                    <div>
                      <div className="text-[18px] font-semibold tracking-tight">
                        {c.name}
                        {c.special && <span className="ml-1.5 text-[#F0B4A4]">★</span>}
                      </div>
                      <div className="text-[12.5px]" style={{ color: c.accent }}>
                        {c.role}
                      </div>
                    </div>
                    <div
                      className={`grid h-8 w-8 place-items-center rounded-full border transition ${
                        on ? "border-transparent bg-white text-ink-900" : "border-white/10 text-zinc-500"
                      }`}
                    >
                      <IconArrow width={15} height={15} />
                    </div>
                  </div>
                  <p className="relative mt-2.5 text-[13.5px] italic leading-relaxed text-zinc-300">“{c.vibe}”</p>
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* sticky CTA */}
      <div className="fixed inset-x-0 bottom-0 z-20 px-6 pb-6">
        <div className="glass-strong mx-auto flex max-w-[760px] items-center gap-4 rounded-2xl p-3 pl-4 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
          {chosen ? (
            <>
              <div className="h-11 w-11 overflow-hidden rounded-xl bg-white/[0.04]">
                <ChibiCanvas character={chosen} width={44} height={44} scale={1.15} footY={72} shadow={false} />
              </div>
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Leading as {chosen.name}</div>
                <div className="text-[12px] text-zinc-500">5 teammates will follow you · WASD to move</div>
              </div>
            </>
          ) : (
            <div className="text-[13.5px] text-zinc-400">Pick a character to lead the squad</div>
          )}
          <button
            onClick={start}
            disabled={!chosen}
            className="ml-auto flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-[13.5px] font-semibold text-ink-900 transition enabled:hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-30"
          >
            Enter Room 404
            <IconArrow width={16} height={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
