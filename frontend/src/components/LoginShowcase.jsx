const features = [
  {
    title: "Custom CRDT Engine",
    description: "Resolves concurrent multi-user edits with deterministic convergence.",
    color: "bg-indigo-500/15 border-indigo-400/20 text-indigo-300",
    path: "M5 21v-3l7-7 7 7v3M12 11V3m-5 5 5-5 5 5",
  },
  {
    title: "Live Sync & Version History",
    description: "WebSocket presence, real-time typing indicators, and event-sourced restore.",
    color: "bg-emerald-500/15 border-emerald-400/20 text-emerald-400",
    path: "M4 12a8 8 0 0 1 13-6l3 3m0-6v6h-6m6 3a8 8 0 0 1-13 6l-3-3m0 6v-6h6",
  },
  {
    title: "JWT & Access Control",
    description: "Owner and collaborator permissions enforced across REST and WebSocket layers.",
    color: "bg-blue-500/15 border-blue-400/20 text-blue-400",
    path: "M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6",
  },
];

export default function LoginShowcase() {
  return (
    <aside className="relative hidden flex-col gap-8 overflow-hidden bg-[#0F172A] p-8 text-white lg:flex">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.28),transparent_55%)]" />
      <svg className="pointer-events-none absolute top-0 right-0 w-[420px] h-[420px] opacity-30" viewBox="0 0 400 400" fill="none" aria-hidden="true">
        <line x1="60" y1="80" x2="220" y2="140" stroke="#3B82F6" strokeWidth="1"></line>
        <line x1="220" y1="140" x2="340" y2="60" stroke="#3B82F6" strokeWidth="1"></line>
        <line x1="220" y1="140" x2="290" y2="260" stroke="#3B82F6" strokeWidth="1"></line>
        <line x1="220" y1="140" x2="110" y2="240" stroke="#60A5FA" strokeWidth="1"></line>
        <circle cx="60" cy="80" r="3.5" fill="#60A5FA"></circle>
        <circle cx="220" cy="140" r="5" fill="#3B82F6"></circle>
        <circle cx="340" cy="60" r="4" fill="#93C5FD"></circle>
        <circle cx="290" cy="260" r="3.5" fill="#60A5FA"></circle>
        <circle cx="110" cy="240" r="3" fill="#60A5FA"></circle>
      </svg>
      <div className="relative my-auto max-w-lg">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 font-mono text-xs/4.5 text-emerald-300">
          <span className="size-2 rounded-full bg-emerald-400 motion-safe:animate-pulse" />
          WebSocket Live Sync
        </div>
        <h2 className="mb-3 text-[34px] leading-tight font-semibold tracking-tight">
          Real-time collaborative editing, built to converge
        </h2>
        <p className="mb-8 text-[15px] leading-relaxed text-slate-300">
          Write plain-text documents together with a custom CRDT algorithm, live cursor presence, and event-sourced version history.
        </p>
        <div className="space-y-3">
          {features.map(({ title, description, color, path }) => (
            <div key={title} className="flex items-start gap-4 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className={`grid size-10 shrink-0 place-items-center rounded-lg border ${color}`}>
                <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                  <path d={path} />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="mt-1 text-xs text-slate-300">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <footer className="relative flex flex-wrap justify-between gap-2 font-mono text-xs text-slate-400">
        <span>Sync Engine • CRDT + WebSocket</span>
        <span className="text-emerald-400">Live cursor presence</span>
      </footer>
    </aside>
  );
}
