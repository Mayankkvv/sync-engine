import { useEffect, useRef, useState } from "react";
import { primaryClass } from "./authStyles";

function RenameField({ doc, onFinish }) {
  const cancelled = useRef(false);
  return (
    <input autoFocus defaultValue={doc.title} aria-label={`Rename ${doc.title}`}
      className="min-h-11 w-full rounded-lg px-3 font-medium ring-2 ring-blue-600 ring-inset outline-none"
      onFocus={event => event.target.select()}
      onBlur={event => onFinish(cancelled.current ? "" : event.target.value.trim())}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Escape") cancelled.current = true;
        if (event.key === "Escape" || event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    />
  );
}

export default function Sidebar({ documents, selectedId, currentUserId, open, loading, busy, error,
  onSelect, onCreate, onClose, onRename, onDelete }) {
  const [renaming, setRenaming] = useState(null);
  const dialog = useRef(null);
  const target = useRef(null);
  const closeButton = useRef(null);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => closeButton.current?.focus({ preventScroll: true }));
    function escape(event) {
      if (event.key === "Escape" && !event.defaultPrevented && !dialog.current?.open) onClose();
    }
    document.addEventListener("keydown", escape);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", escape);
      document.getElementById("drawer-toggle")?.focus();
    };
  }, [open, onClose]);

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={onClose} />}
      <aside id="doc-sidebar" aria-label="Documents"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white duration-200 ease-[cubic-bezier(0.2,0,0,1)] md:visible md:static md:z-auto md:translate-x-0 md:shadow-none ${open ? "transition-transform shadow-[0_12px_28px_rgba(15,23,42,0.18)]" : "max-md:pointer-events-none invisible -translate-x-full transition-[translate,visibility]"}`}>
        <div className="flex items-center gap-2 border-b border-slate-200 p-3">
          <button className={primaryClass + " flex-1"} disabled={busy || loading} onClick={() => onCreate()}>
            + New Document
          </button>
          <button ref={closeButton} className="grid size-10 place-items-center rounded-lg border border-slate-200 text-xl hover:bg-slate-100 md:hidden" aria-label="Close document sidebar" onClick={onClose}>×</button>
        </div>
        <nav aria-label="Document list" className="flex-1 space-y-1 overflow-y-auto p-2">
          {!selectedId && <h2 className="px-2 pt-2 pb-1 text-xs font-medium tracking-wider text-slate-600 uppercase">Documents</h2>}
          {loading && <p className="p-3 text-slate-500">Loading...</p>}
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">Couldn&apos;t reach the server: {error}</p>}
          {!loading && !error && !documents.length && (
            <div className="py-6 text-center text-xs text-slate-600">
              <svg aria-hidden="true" className="mx-auto mb-1 size-7 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M2 19V5h7l2 2h10v4M2 19l4-8h17l-4 8Z" />
              </svg>
              No documents yet.
            </div>
          )}
          {documents.map(doc => {
            const owner = doc.isOwner ?? ((doc.owner?._id ?? doc.owner?.id ?? doc.owner) === currentUserId);
            const active = doc._id === selectedId;
            const title = doc.title || "Untitled Document";
            if (renaming === doc._id) return (
              <RenameField key={doc._id} doc={doc} onFinish={value => {
                setRenaming(null);
                if (value && value !== doc.title) onRename(doc._id, value);
              }} />
            );
            return (
              <div key={doc._id} className={`group flex min-h-11 items-center gap-1 rounded-lg px-2 ${active ? "bg-slate-100" : "hover:bg-slate-50"}`}>
                <button title={title} aria-current={active || undefined} onClick={() => onSelect(doc._id)}
                  className="flex min-h-10 min-w-0 flex-1 items-center gap-2 px-1 text-left font-medium aria-current:font-semibold">
                  <span className="truncate">{title}</span>
                  {!owner && <span className="rounded-full border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600">Shared</span>}
                </button>
                <div className="flex shrink-0 gap-1 text-xs font-medium text-slate-600 md:hidden md:group-hover:flex md:group-focus-within:flex">
                  <button disabled={busy} className="p-1 hover:text-slate-900" onClick={() => setRenaming(doc._id)}>Rename</button>
                  {owner && <button disabled={busy} className="p-1 hover:text-red-600" onClick={() => {
                    target.current = doc._id;
                    dialog.current.showModal();
                  }}>Delete</button>}
                </div>
              </div>
            );
          })}
        </nav>
      </aside>
      <dialog ref={dialog} role="alertdialog" aria-labelledby="delete-warning"
        className="fixed inset-x-0 top-16 mx-auto w-[calc(100%-2rem)] max-w-[400px] rounded-xl border border-slate-200 bg-white p-6 text-slate-800 shadow-xl backdrop:bg-slate-800/20">
        <p id="delete-warning">Delete this document? This can&apos;t be undone.</p>
        <form method="dialog" className="mt-4 flex justify-end gap-2">
          <button className="min-h-9 rounded-lg border border-slate-200 px-4 font-medium hover:bg-slate-100">Cancel</button>
          <button className="min-h-9 rounded-lg bg-slate-800 px-4 font-semibold text-white hover:bg-slate-700"
            onClick={() => onDelete(target.current)}>OK</button>
        </form>
      </dialog>
    </>
  );
}
