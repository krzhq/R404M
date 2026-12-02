"use client";

import { useEffect, useRef } from "react";
import { Room404Engine, type EngineCallbacks } from "@/lib/game/engine";

interface Props extends EngineCallbacks {
  leaderId: string;
  onReady: (engine: Room404Engine) => void;
}

/** Thin React wrapper: mounts the engine, forwards callbacks through a ref so they are never stale. */
export function GameCanvas({ leaderId, onReady, ...callbacks }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cbRef = useRef(callbacks);
  cbRef.current = callbacks;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    const engine = new Room404Engine(canvasRef.current!, leaderId, {
      onNearTerminal: (i) => cbRef.current.onNearTerminal(i),
      onInteract: (i) => cbRef.current.onInteract(i),
      onEnterRoom: (i) => cbRef.current.onEnterRoom(i),
    });
    engine.start();
    readyRef.current(engine);
    return () => engine.destroy();
  }, [leaderId]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}
