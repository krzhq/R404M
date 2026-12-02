"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Room404Engine } from "@/lib/game/engine";
import { ROOMS } from "@/lib/game/world";
import { ROOM_SETS, LESSON } from "@/lib/lesson";
import { playAlarmBeep, playPowerDown, playUnlock } from "@/lib/sound";
import { CHARACTERS, getCharacter } from "@/lib/characters";
import { GameCanvas } from "./GameCanvas";
import { TerminalModal } from "./TerminalModal";
import { VictoryScreen } from "./VictoryScreen";
import { Logo } from "@/components/ui/Logo";
import { ChibiCanvas } from "@/components/ui/ChibiCanvas";
import { IconCheck, IconClock, IconLock } from "@/components/ui/Icons";

type Chaos = { kind: "blackout" | "alarm"; left: number; total: number } | null;

const BLACKOUT_SECS = 10;
const ALARM_SECS = 30;
const HINT_PENALTY = 15;
const LOCKDOWN_PENALTY = 20;

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function PlayScreen({ leaderId }: { leaderId: string }) {
  const leader = getCharacter(leaderId);
  const squad = [leader, ...CHARACTERS.filter((c) => c.id !== leader.id)];

  const engineRef = useRef<Room404Engine | null>(null);
  const [near, setNear] = useState<number | null>(null);
  const [solved, setSolved] = useState(0);
  const [progress, setProgress] = useState([0, 0, 0]);
  const [active, setActive] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [victory, setVictory] = useState(false);
  const [toast, setToast] = useState<{ id: number; room: number; text: string } | null>({ id: 0, room: 0, text: "Find the terminal" });
  const [penalty, setPenalty] = useState(0);
  const [penaltyFlash, setPenaltyFlash] = useState<{ id: number; text: string } | null>(null);
  const [chaos, setChaos] = useState<Chaos>(null);
  const chaosFired = useRef({ blackout: false, alarm: false });
  const roomRef = useRef(0);
  const totalTime = seconds + penalty;

  const addPenalty = useCallback((secs: number) => {
    setPenalty((p) => p + secs);
    setPenaltyFlash({ id: Date.now(), text: `+${secs}s` });
  }, []);

  // ── chaos events ──
  const startChaos = useCallback((kind: "blackout" | "alarm") => {
    const total = kind === "blackout" ? BLACKOUT_SECS : ALARM_SECS;
    setChaos({ kind, left: total, total });
    if (kind === "blackout") {
      engineRef.current?.setBlackout(true);
      playPowerDown();
    } else {
      engineRef.current?.setAlarm(true);
      playAlarmBeep();
    }
  }, []);

  const endChaos = useCallback(
    (kind: "blackout" | "alarm", expired: boolean) => {
      setChaos(null);
      if (kind === "blackout") {
        engineRef.current?.setBlackout(false);
        setToast({ id: Date.now(), room: roomRef.current, text: "Backup power restored" });
      } else {
        engineRef.current?.setAlarm(false);
        if (expired) {
          addPenalty(LOCKDOWN_PENALTY);
          setToast({ id: Date.now(), room: roomRef.current, text: `Lockdown triggered · +${LOCKDOWN_PENALTY}s` });
        }
      }
    },
    [addPenalty],
  );

  // chaos countdown (side effects stay outside the state updater)
  const chaosRef = useRef<Chaos>(null);
  chaosRef.current = chaos;
  useEffect(() => {
    if (!chaos || victory) return;
    const id = setInterval(() => {
      const c = chaosRef.current;
      if (!c) return;
      const left = c.left - 1;
      if (c.kind === "alarm" && (left > ALARM_SECS - 3 || (left <= 5 && left > 0))) playAlarmBeep();
      if (left <= 0) endChaos(c.kind, true);
      else setChaos({ ...c, left });
    }, 1000);
    return () => clearInterval(id);
  }, [chaos?.kind, victory, endChaos]); // eslint-disable-line react-hooks/exhaustive-deps

  // penalty flash auto-hide
  useEffect(() => {
    if (!penaltyFlash) return;
    const id = setTimeout(() => setPenaltyFlash(null), 1600);
    return () => clearTimeout(id);
  }, [penaltyFlash]);

  // timer
  useEffect(() => {
    if (victory) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [victory]);

  // auto-hide toast
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    engineRef.current?.setPaused(active !== null || victory);
  }, [active, victory]);

  const onInteract = useCallback(
    (i: number) => {
      if (i <= solved) setActive(i);
    },
    [solved],
  );

  const onEnterRoom = useCallback(
    (i: number) => {
      roomRef.current = i;
      setToast({ id: Date.now(), room: i, text: i === 2 ? "Final terminal · 3 locks" : "Terminal ahead · 3 locks" });
      // scripted chaos so every demo run gets the same dramatic beats
      if (i === 1 && !chaosFired.current.blackout) {
        chaosFired.current.blackout = true;
        setTimeout(() => startChaos("blackout"), 1400);
      }
      if (i === 2 && !chaosFired.current.alarm) {
        chaosFired.current.alarm = true;
        setTimeout(() => startChaos("alarm"), 1600);
      }
    },
    [startChaos],
  );

  const onRoomComplete = () => {
    const i = active!;
    setActive(null);
    playUnlock();
    engineRef.current?.solve(i);
    setSolved(i + 1);
    if (i === 2 && chaos?.kind === "alarm") {
      engineRef.current?.setAlarm(false);
      setChaos(null);
    }
    if (i === 2) setTimeout(() => setVictory(true), 1600);
    else setToast({ id: Date.now(), room: i, text: "Blast door unlocked → next room" });
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-ink-950 select-none">
      <GameCanvas
        leaderId={leader.id}
        onReady={(e) => (engineRef.current = e)}
        onNearTerminal={setNear}
        onInteract={onInteract}
        onEnterRoom={onEnterRoom}
      />

      {/* top HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start gap-4 p-4">
        <Link href="/" className="pointer-events-auto glass-strong rounded-2xl px-3 py-2.5">
          <Logo compact />
        </Link>

        <div className="glass-strong flex items-center gap-1 rounded-2xl p-1.5">
          {ROOMS.map((r, i) => {
            const done = i < solved;
            const current = i === solved;
            return (
              <div
                key={r.name}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] transition ${
                  current ? "bg-white/[0.07] text-white" : done ? "text-mint" : "text-zinc-500"
                }`}
              >
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-semibold ${
                    done ? "bg-mint text-ink-900" : current ? "text-ink-900" : "bg-white/[0.06]"
                  }`}
                  style={current ? { background: r.accent } : undefined}
                >
                  {done ? <IconCheck width={11} height={11} strokeWidth={3.2} /> : current ? i + 1 : <IconLock width={10} height={10} />}
                </span>
                <span className="hidden md:inline">{r.name}</span>
                {current && (
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                    {progress[i]}/{ROOM_SETS[i].questions.length}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="relative ml-auto">
          <div className="glass-strong flex items-center gap-2 rounded-2xl px-4 py-3 font-mono text-[14px] tabular-nums text-zinc-100">
            <IconClock width={15} height={15} className="text-zinc-500" />
            {fmt(totalTime)}
          </div>
          {penaltyFlash && (
            <div key={penaltyFlash.id} className="absolute -bottom-7 right-2 animate-fade-up font-mono text-[13px] font-semibold text-[#F472B6]">
              {penaltyFlash.text}
            </div>
          )}
        </div>

        <div className="glass-strong hidden items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-3 sm:flex">
          <div className="flex -space-x-2">
            {squad.map((c, i) => (
              <div
                key={c.id}
                className={`h-9 w-9 overflow-hidden rounded-full border-2 bg-ink-700 ${i === 0 ? "border-white/80" : "border-ink-800"}`}
                title={c.name}
              >
                <ChibiCanvas character={c} width={36} height={36} scale={0.95} footY={60} shadow={false} animate={false} />
              </div>
            ))}
          </div>
          <div className="leading-tight">
            <div className="text-[12px] font-medium">Squad of 6</div>
            <div className="text-[11px] text-zinc-500">{leader.name} leading</div>
          </div>
        </div>
      </div>

      {/* chaos banner */}
      {chaos && !victory && (
        <div className="pointer-events-none absolute left-1/2 top-24 z-20 w-[min(460px,calc(100vw-32px))] -translate-x-1/2 animate-fade-up">
          <div
            className={`glass-strong overflow-hidden rounded-2xl border ${
              chaos.kind === "alarm" ? "border-rose/60 shadow-[0_0_60px_-10px_rgba(251,113,133,0.7)]" : "border-amber-200/30"
            }`}
          >
            <div className="flex items-center gap-3 px-4 py-3">
              <span className={`text-[18px] ${chaos.kind === "alarm" ? "animate-pulse" : ""}`}>{chaos.kind === "alarm" ? "🚨" : "🔦"}</span>
              <div className="min-w-0 flex-1">
                <div className={`font-mono text-[11px] uppercase tracking-[0.18em] ${chaos.kind === "alarm" ? "text-rose" : "text-amber-200"}`}>
                  {chaos.kind === "alarm" ? "Intruder alarm" : "Power failure"}
                </div>
                <div className="text-[13.5px] text-zinc-200">
                  {chaos.kind === "alarm" ? "Hack the core before lockdown!" : "Flashlight mode · stay close to your squad"}
                </div>
              </div>
              <div className={`font-mono text-[22px] font-semibold tabular-nums ${chaos.kind === "alarm" ? "text-rose" : "text-amber-100"}`}>
                {fmt(chaos.left)}
              </div>
            </div>
            <div className="h-1 bg-white/[0.06]">
              <div
                className={`h-full transition-[width] duration-1000 ease-linear ${chaos.kind === "alarm" ? "bg-rose" : "bg-amber-200"}`}
                style={{ width: `${(chaos.left / chaos.total) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* room toast */}
      {toast && !victory && (
        <div key={`toast-${toast.id}`} className={`pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 animate-fade-up ${chaos ? "top-[176px]" : "top-24"}`}>
          <div className="glass-strong flex items-center gap-3 rounded-2xl px-5 py-3">
            <span className="font-mono text-[11px] tracking-[0.16em]" style={{ color: ROOMS[toast.room].accent }}>
              ROOM {ROOMS[toast.room].code}
            </span>
            <span className="text-[14px] font-semibold">{ROOMS[toast.room].name}</span>
            <span className="text-[13px] text-zinc-400">· {toast.text}</span>
          </div>
        </div>
      )}

      {/* bottom hint */}
      {!victory && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center p-5">
          <div className="glass-strong flex items-center gap-3 rounded-2xl px-4 py-2.5 text-[12.5px] text-zinc-400">
            <span className="flex gap-1">
              {["W", "A", "S", "D"].map((k) => (
                <span key={k} className="kbd">{k}</span>
              ))}
            </span>
            move
            <span className="text-zinc-700">·</span>
            <span className={`kbd ${near !== null ? "border-mint/60 bg-mint/20 text-mint" : ""}`}>E</span>
            hack terminal
            <span className="text-zinc-700">·</span>
            <span className="text-zinc-500">{LESSON.topic}</span>
          </div>
        </div>
      )}

      {active !== null && (
        <TerminalModal
          key={`terminal-${active}`}
          set={ROOM_SETS[active]}
          accent={ROOMS[active].accent}
          startAt={progress[active]}
          onProgress={(n) => setProgress((p) => p.map((v, k) => (k === active ? n : v)))}
          onComplete={onRoomComplete}
          onWrong={() => setMistakes((m) => m + 1)}
          onClose={() => setActive(null)}
          onHint={() => addPenalty(HINT_PENALTY)}
        />
      )}

      {victory && <VictoryScreen seconds={totalTime} mistakes={mistakes} leaderId={leader.id} />}
    </div>
  );
}
