"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { GeneratingOverlay } from "./GeneratingOverlay";
import { LESSON } from "@/lib/lesson";
import { IconBell, IconFile, IconSearch, IconSparkle, IconUpload } from "@/components/ui/Icons";

type Phase = "idle" | "uploading" | "generating";

const STATS = [
  { label: "Rooms generated", value: "14", delta: "+3 this week" },
  { label: "Students engaged", value: "112", delta: "4 classes" },
  { label: "Avg. completion", value: "94%", delta: "+18% vs quizzes" },
];

const RECENT = [
  { title: "Present Perfect Heist", meta: "10A · 28 students", score: "91%", tone: "mint" },
  { title: "Phrasal Verbs Lab", meta: "11B · 24 students", score: "87%", tone: "lavender" },
  { title: "Conditionals Vault", meta: "9C · 26 students", score: "95%", tone: "mint" },
];

export function DashboardScreen() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    router.prefetch("/select");
  }, [router]);

  // Simulated upload: no file dialog, so the demo recording stays clean.
  const startUpload = () => {
    if (phase !== "idle") return;
    setPhase("uploading");
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1100);
      setProgress(p);
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(() => setPhase("generating"), 250);
    };
    requestAnimationFrame(tick);
  };

  const goToLobby = useCallback(() => router.push("/select"), [router]);

  return (
    <div className="bg-app flex min-h-screen">
      <Sidebar />

      <main className="relative flex-1 overflow-hidden">
        <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />

        <div className="relative mx-auto max-w-[1180px] px-6 py-8 lg:px-10">
          {/* header */}
          <header className="flex items-center gap-4">
            <div>
              <p className="text-[12.5px] text-zinc-500">Wednesday, 11 November</p>
              <h1 className="mt-1 text-[26px] font-semibold tracking-tight">Good morning, Miss Aidana</h1>
            </div>
            <div className="ml-auto hidden items-center gap-2 md:flex">
              <div className="glass flex h-10 w-64 items-center gap-2 rounded-xl px-3 text-[13px] text-zinc-500">
                <IconSearch width={16} height={16} />
                Search rooms, classes…
                <span className="kbd ml-auto">⌘K</span>
              </div>
              <button className="glass grid h-10 w-10 place-items-center rounded-xl text-zinc-400">
                <IconBell width={17} height={17} />
              </button>
            </div>
          </header>

          {/* stats */}
          <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {STATS.map((s, i) => (
              <div key={s.label} className="glass animate-fade-up rounded-2xl p-5" style={{ animationDelay: `${i * 60}ms` }}>
                <div className="text-[12.5px] text-zinc-500">{s.label}</div>
                <div className="mt-2 flex items-end justify-between">
                  <div className="text-[30px] font-semibold tracking-tight tabular-nums">{s.value}</div>
                  <div className="mb-1.5 text-[12px] text-mint">{s.delta}</div>
                </div>
              </div>
            ))}
          </section>

          <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]">
            {/* upload */}
            <div className="glass relative overflow-hidden rounded-3xl p-6 lg:p-8">
              <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lavender/20 blur-[90px]" />
              <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-mint/10 blur-[90px]" />

              <div className="relative flex items-center gap-2 text-[12px] font-medium text-lavender-soft">
                <IconSparkle width={15} height={15} />
                AI Room Generator
              </div>
              <h2 className="relative mt-2 text-[22px] font-semibold tracking-tight">Turn your lesson into an escape room</h2>
              <p className="relative mt-1.5 max-w-lg text-[14px] leading-relaxed text-zinc-400">
                Drop in your slides. Room 404 reads the vocabulary and grammar, then builds a co-op mission your class plays in minutes.
              </p>

              <button
                onClick={startUpload}
                className="group relative mt-7 flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-12 text-center transition hover:border-lavender/50 hover:bg-lavender/[0.04]"
              >
                {phase === "idle" ? (
                  <>
                    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-mint/20 to-lavender/25 text-white ring-1 ring-white/10 transition group-hover:scale-105">
                      <IconUpload width={24} height={24} />
                    </div>
                    <div className="mt-5 text-[16px] font-semibold">Upload Lesson Presentation (PDF)</div>
                    <div className="mt-1.5 text-[13px] text-zinc-500">PDF, PPTX or Keynote · up to 50 MB</div>
                    <div className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[13px] font-semibold text-ink-900 shadow-[0_8px_30px_-8px_rgba(255,255,255,0.35)]">
                      Choose file
                    </div>
                  </>
                ) : (
                  <div className="w-full max-w-md animate-fade-up">
                    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-ink-800/80 p-3 text-left">
                      <div className="grid h-10 w-10 place-items-center rounded-lg bg-rose/15 text-rose">
                        <IconFile width={20} height={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13.5px] font-medium">{LESSON.file}</div>
                        <div className="mt-0.5 text-[12px] text-zinc-500">
                          {LESSON.size} · {LESSON.slides} slides
                        </div>
                      </div>
                      <div className="font-mono text-[12px] tabular-nums text-zinc-400">{Math.round(progress * 100)}%</div>
                    </div>
                    <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                      <div className="h-full rounded-full bg-mint transition-[width]" style={{ width: `${progress * 100}%` }} />
                    </div>
                  </div>
                )}
              </button>

              <div className="relative mt-5 flex flex-wrap gap-2">
                {[`Class ${LESSON.className}`, "6 players", `Level ${LESSON.level}`, "Theme: Cyber Lab", "Co-op mode"].map((c) => (
                  <span key={c} className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-[12px] text-zinc-400">
                    {c}
                  </span>
                ))}
              </div>
            </div>

            {/* recent */}
            <div className="glass rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold">Recent rooms</h3>
                <span className="text-[12px] text-zinc-500">This month</span>
              </div>
              <ul className="mt-5 space-y-3">
                {RECENT.map((r) => (
                  <li key={r.title} className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                    <div
                      className={`grid h-10 w-10 place-items-center rounded-xl font-mono text-[11px] font-semibold ${
                        r.tone === "mint" ? "bg-mint/10 text-mint" : "bg-lavender/15 text-lavender"
                      }`}
                    >
                      404
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-medium">{r.title}</div>
                      <div className="text-[12px] text-zinc-500">{r.meta}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[13.5px] font-semibold tabular-nums">{r.score}</div>
                      <div className="text-[11px] text-zinc-500">accuracy</div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-5 rounded-2xl border border-lavender/20 bg-lavender/[0.06] p-4">
                <div className="text-[12.5px] font-medium text-lavender-soft">Insight</div>
                <p className="mt-1 text-[13px] leading-relaxed text-zinc-300">
                  Class 11B finishes rooms 2× faster when idioms come with example sentences.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      {phase === "generating" && <GeneratingOverlay onDone={goToLobby} />}
    </div>
  );
}
