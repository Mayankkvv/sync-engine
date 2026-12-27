import { useEffect, useId, useRef } from "react";

export default function EditorDialog({ title, onClose, wide = false, children }) {
  const headingId = useId();
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-labelledby={headingId} onCancel={onClose}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className={`m-auto max-h-[85dvh] w-[calc(100%-1.5rem)] rounded-xl border border-slate-200 bg-white text-slate-800 shadow-[0_12px_28px_rgba(15,23,42,0.18)] backdrop:bg-black/30 md:w-[calc(100%-2rem)] ${wide ? "max-w-2xl overflow-hidden md:max-h-[80dvh]" : "max-w-md"}`}>
      <div className={`flex flex-col ${wide ? "max-h-[calc(85dvh-2px)] md:h-[calc(80dvh-2px)]" : "gap-3 p-6"}`}>
        <header className={`flex shrink-0 items-center justify-between gap-3 ${wide ? "border-b border-slate-200 px-6 py-4" : ""}`}>
          <h2 id={headingId} className="text-lg/6 font-semibold tracking-[-0.01em]">{title}</h2>
          <button type="button" className="min-h-9 rounded-lg px-2 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-800" onClick={onClose}>
            Close
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
