export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="rounded-[11px] bg-gradient-to-br from-mint to-lavender p-px shadow-[0_0_24px_-6px_rgba(167,139,250,0.6)]">
        <div className="grid h-8 w-8 place-items-center rounded-[10px] bg-ink-900 font-mono text-[10px] font-semibold tracking-tight text-white">
          404
        </div>
      </div>
      {!compact && (
        <div className="leading-none">
          <div className="text-[15px] font-semibold tracking-tight text-white">Room 404</div>
          <div className="mt-1 text-[10.5px] tracking-wide text-zinc-500">AI escape rooms</div>
        </div>
      )}
    </div>
  );
}
