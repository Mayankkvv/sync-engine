const templates = [
  ["blank", "Blank Document", "Start fresh with a clean slate.", "M14 2H5v20h14V7l-5-5Zm0 0v6h5M8 14h8m-4-4v8"],
  ["meeting", "Meeting Notes", "Track agendas and action items.", "M3 5h18v16H3ZM7 2v6m10-6v6M3 10h18M7 14h10M7 17h6"],
  ["api", "API Spec", "Draft endpoints and sync webhooks.", "M8 4H6v6l-3 2 3 2v6h2m8-16h2v6l3 2-3 2v6h-2M10 12h.1m3.9 0h.1"],
];

export default function Welcome({ onCreate, disabled, error }) {
  return (
    <main className="flex min-w-0 flex-1 flex-col items-center overflow-y-auto p-6 sm:p-8">
      {error ? (
        <p className="my-auto text-center text-slate-600">Select a document from the sidebar, or create a new one.</p>
      ) : (
        <div className="my-auto flex w-full max-w-2xl flex-col items-center">
          <div aria-hidden="true" className="relative mb-6 grid size-34 place-items-center">
            <div className="absolute inset-0 rounded-full border border-dashed border-blue-600/30 motion-safe:animate-[spin_24s_linear_infinite]" />
            <div className="absolute inset-4 rounded-full border border-blue-600/20 motion-safe:animate-[spin_12s_linear_infinite_reverse]">
              <span className="absolute -top-1 left-1/2 size-2 rounded-full bg-blue-600" />
            </div>
            <div className="relative flex h-19 w-16 flex-col justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 shadow-md motion-safe:animate-[float-page_4s_ease-in-out_infinite]">
              <span className="h-1.5 rounded-full bg-blue-600/70" />
              <span className="h-1.5 w-4/5 rounded-full bg-slate-200" />
              <span className="h-1.5 rounded-full bg-slate-200" />
              <span className="h-1.5 w-2/3 rounded-full bg-slate-200" />
            </div>
          </div>
          <h1 className="text-center text-2xl font-semibold tracking-tight">Ready to sync your ideas</h1>
          <p className="mt-1 mb-8 max-w-md text-center text-slate-600">
            Select a document from the sidebar, or start from a quick template below to collaborate in real time.
          </p>
          <div className="grid w-full gap-3 sm:grid-cols-3">
            {templates.map(([key, label, description, path]) => (
              <button key={key} disabled={disabled} onClick={() => onCreate(key)}
                className="group flex flex-col items-start rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-600 hover:shadow-md">
                <span className={`mb-3 grid size-9 place-items-center rounded-lg bg-slate-100 ${key === "meeting" ? "group-hover:bg-emerald-50 group-hover:text-emerald-600" : "group-hover:text-blue-600"}`}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
                    <path d={path} />
                  </svg>
                </span>
                <span className="block font-semibold">{label}</span>
                <span className="mt-1 block text-xs text-slate-600">{description}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
