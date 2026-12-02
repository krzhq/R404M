import { Logo } from "@/components/ui/Logo";
import { IconDoor, IconGrid, IconUsers } from "@/components/ui/Icons";

const NAV: { label: string; icon: typeof IconGrid; active?: boolean }[] = [
  { label: "Dashboard", icon: IconGrid, active: true },
  { label: "My rooms", icon: IconDoor },
  { label: "Classes", icon: IconUsers },
];

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-white/[0.06] bg-ink-950/60 px-4 py-6 lg:flex">
      <div className="px-2">
        <Logo />
      </div>

      <nav className="mt-10 space-y-1">
        {NAV.map(({ label, icon: Icon, active }) => (
          <div
            key={label}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition ${
              active ? "bg-white/[0.06] text-white" : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200"
            }`}
          >
            <Icon className={active ? "text-mint" : ""} />
            <span className="flex-1">{label}</span>
          </div>
        ))}
      </nav>

      <div className="mt-auto space-y-4">
        <div className="glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-zinc-400">Free plan</span>
            <span className="font-medium text-zinc-200">2 / 3 rooms</span>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-mint to-lavender" />
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-zinc-500">Unlimited AI rooms and class analytics with Pro.</p>
          <button className="mt-3 w-full rounded-xl bg-white py-2 text-[12.5px] font-semibold text-ink-900 transition hover:bg-zinc-200">
            Upgrade · $12/mo
          </button>
        </div>

        <div className="flex items-center gap-3 px-2">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#F0B4A4] to-[#C98A79] text-[13px] font-semibold text-ink-900">
            A
          </div>
          <div className="leading-tight">
            <div className="text-[13px] font-medium text-zinc-100">Miss Aidana</div>
            <div className="text-[11.5px] text-zinc-500">English · Grade 11</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
