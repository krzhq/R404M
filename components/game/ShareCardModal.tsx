"use client";

import { useEffect, useState } from "react";
import { renderSquadCard, type SquadCardData } from "@/lib/squadCard";

/** Preview + download / native share for the 9:16 Squad Card. */
export function ShareCardModal({ data, onClose }: { data: SquadCardData; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [shared, setShared] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    renderSquadCard(data).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [data]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.code === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const share = async () => {
    if (!url) return;
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], "room404-squad.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Room 404 cleared", text: "Can your class beat us? #Room404Challenge" });
        setShared("Shared!");
        return;
      }
    } catch {
      /* user cancelled or sharing unsupported → fall back to download */
    }
    const a = document.createElement("a");
    a.href = url;
    a.download = "room404-squad.png";
    a.click();
    setShared("Saved to your downloads");
  };

  return (
    <div className="absolute inset-0 z-50 grid place-items-center bg-ink-950/80 p-6 backdrop-blur-md animate-fade-in" onClick={onClose}>
      <div className="flex max-h-full animate-scale-in items-center gap-8" onClick={(e) => e.stopPropagation()}>
        {/* phone-style preview */}
        <div className="relative shrink-0 rounded-[34px] border border-white/10 bg-black p-2.5 shadow-[0_40px_120px_-30px_rgba(167,139,250,0.55)]">
          <div className="relative aspect-[9/16] h-[min(78vh,620px)] overflow-hidden rounded-[26px] bg-ink-900">
            {url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt="Room 404 squad card" className="h-full w-full animate-fade-in object-cover" />
            ) : (
              <div className="grid h-full place-items-center text-[13px] text-zinc-500">Rendering card…</div>
            )}
          </div>
        </div>

        {/* actions */}
        <div className="hidden w-[300px] md:block">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-lavender-soft">Squad card · 1080×1920</div>
          <h3 className="mt-2 text-[26px] font-semibold leading-tight tracking-tight">Post your squad.</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-zinc-400">
            Ready for Instagram &amp; TikTok stories. Tag your class and challenge them to beat your time.
          </p>

          <button
            onClick={share}
            disabled={!url}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F472B6] via-lavender to-mint px-5 py-3.5 text-[14px] font-semibold text-ink-900 shadow-[0_12px_40px_-10px_rgba(244,114,182,0.7)] transition hover:brightness-110 disabled:opacity-40"
          >
            Share to Stories
          </button>
          <a
            href={url ?? undefined}
            download="room404-squad.png"
            className="mt-2.5 flex w-full items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-[13.5px] font-medium text-zinc-200 transition hover:bg-white/[0.08]"
          >
            Download PNG
          </a>
          {shared && <div className="mt-3 animate-fade-up text-center text-[12.5px] text-mint">{shared}</div>}

          <div className="mt-8 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
            <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">Growth loop</div>
            <p className="mt-1.5 text-[15px] font-medium leading-snug text-white">“Every finished room is a free ad on Instagram.”</p>
          </div>

          <button onClick={onClose} className="mt-5 w-full text-center text-[12.5px] text-zinc-500 transition hover:text-zinc-300">
            Back to results
          </button>
        </div>
      </div>
    </div>
  );
}
