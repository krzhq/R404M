"use client";

import { useEffect, useRef } from "react";
import type { Character } from "@/lib/characters";
import { drawChibi } from "@/lib/chibi";

interface Props {
  character: Character;
  width: number;
  height: number;
  scale: number;
  /** y of the feet inside the canvas (css px) */
  footY: number;
  facing?: 1 | -1;
  animate?: boolean;
  shadow?: boolean;
  /** animated speaking mouth + small laptop gestures */
  talking?: boolean;
  /** happy wink on the near eye */
  wink?: boolean;
  /** Miss Aidana's open-laptop pose */
  laptopOpen?: boolean;
  className?: string;
}

/** Small animated canvas that renders one chibi (portraits, avatars, HUD). */
export function ChibiCanvas({
  character, width, height, scale, footY, facing = 1, animate = true, shadow = true,
  talking = false, wink = false, laptopOpen = false, className,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  // live flags read by the animation loop without restarting it
  const live = useRef({ talking, wink });
  live.current = { talking, wink };

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    let raf = 0;
    let nextBlink = 1 + Math.random() * 2;
    const phase = Math.random() * 6;
    const start = performance.now();

    const frame = (now: number) => {
      const t = (now - start) / 1000;
      if (t > nextBlink + 0.13) nextBlink = t + 2.2 + Math.random() * 3;
      const { talking: isTalking, wink: isWink } = live.current;
      const talk = isTalking
        ? Math.max(0, Math.sin(t * 13)) * (0.6 + 0.4 * Math.sin(t * 2.7)) * (Math.sin(t * 1.9) > -0.55 ? 1 : 0)
        : 0;
      const gesture = laptopOpen ? Math.sin(t * 2.1) * 0.04 + (isTalking ? Math.sin(t * 5.3) * 0.02 : 0) : 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      drawChibi(ctx, character, {
        talk,
        wink: isWink,
        laptopOpen,
        gesture,
        x: width / 2,
        y: footY,
        scale,
        facing,
        t: t + phase,
        shadow,
        blink: animate && !isWink && t > nextBlink && t < nextBlink + 0.13,
      });
      if (animate) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [character, width, height, scale, footY, facing, animate, shadow, laptopOpen]);

  return <canvas ref={ref} style={{ width, height }} className={className} />;
}
