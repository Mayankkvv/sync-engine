import LoginShowcase from "./LoginShowcase";
import ThemeToggle from "./ThemeToggle";

export function AuthNotice({ error, children, panel = false }) {
  return (
    <div role={error ? "alert" : "status"}
      className={`flex gap-2 rounded-lg border px-3 ${panel
        ? "items-start py-3 text-sm"
        : "items-center py-2 text-xs font-medium"} ${error
        ? "border-red-600/30 bg-danger-bg text-danger"
        : "border-emerald-600/30 bg-success-bg text-success"}`}>
      <svg aria-hidden="true" className="size-4.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <path d={error ? "M12 6v8m0 2v2" : "M7 12l3 3 7-7"} />
      </svg>
      {children}
    </div>
  );
}

export default function AuthCard({ heading, description, children }) {
  return (
    <main className="grid min-h-dvh bg-canvas font-[Inter,system-ui,sans-serif] text-sm text-ink antialiased lg:grid-cols-2">
      <title>{heading + " — Sync Engine"}</title>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono&display=swap" />
      <LoginShowcase />
      <section aria-labelledby="auth-heading" className="flex flex-col items-center justify-center p-4 sm:p-8">
        <div className="mb-6 flex w-full max-w-sm items-center justify-between gap-3 text-[22px] leading-tight font-semibold tracking-tight">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="flex w-10">
              <span className="size-6 rounded-full bg-[#64748B] opacity-90" />
              <span className="-ml-3 size-6 rounded-full bg-[#2563EB] opacity-90" />
            </span>
            Sync Engine
          </div>
          <ThemeToggle />
        </div>
        <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-6 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]">
          <h1 id="auth-heading" className="text-lg/6 font-semibold tracking-[-0.01em]">{heading}</h1>
          {description && <p className="mt-1 text-xs text-muted">{description}</p>}
          <div className="mt-4">{children}</div>
        </div>
      </section>
    </main>
  );
}
