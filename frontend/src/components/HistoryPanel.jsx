import { useEffect, useState } from "react";
import EditorDialog from "./EditorDialog";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/documents";
const timestamp = new Intl.DateTimeFormat("en-US", {
  month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
});

async function requestVersion(documentId, token, path, options) {
  const response = await fetch(`${API_URL}/${documentId}/${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`Server responded with status ${response.status}`);
  return response.json();
}

export default function HistoryPanel({ documentId, token, onClose }) {
  const [logs, setLogs] = useState(null);
  const [listError, setListError] = useState("");
  const [selected, setSelected] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    requestVersion(documentId, token, "history", { signal })
      .then(data => { if (!signal.aborted) setLogs(data); })
      .catch(err => { if (!signal.aborted) setListError(err.message); });
    return () => controller.abort();
  }, [documentId, token]);

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    const { signal } = controller;
    requestVersion(documentId, token, "version/" + selected.id, { signal })
      .then(data => { if (!signal.aborted) setPreview(data.content); })
      .catch(err => { if (!signal.aborted) setError("Couldn't load snapshot: " + err.message); });
    return () => controller.abort();
  }, [documentId, token, selected]);

  async function restore() {
    if (!selected || preview === null || restoring) return;
    setRestoring(true);
    setError("");
    try {
      await requestVersion(documentId, token, "restore/" + selected.id, { method: "POST" });
      onClose();
    } catch (err) {
      setError("Couldn't restore version: " + err.message);
      setRestoring(false);
    }
  }

  return (
    <EditorDialog title="Version History" wide onClose={onClose}>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <section aria-label="Version list" className="max-h-40 w-full shrink-0 overflow-y-auto border-b border-slate-200 p-2 md:max-h-none md:w-1/3 md:border-r md:border-b-0">
          {listError && <p role="alert" className="panel-error">Couldn&apos;t load version history: {listError}</p>}
          {!logs && !listError && <p role="status" className="p-2 text-slate-600">Loading...</p>}
          {logs?.length === 0 && <p className="p-2 text-slate-600">No history yet.</p>}
          <ul className="space-y-1">
            {logs?.map(log => (
              <li key={log._id}>
                <button disabled={restoring} aria-pressed={selected?.id === log._id}
                  className="w-full rounded-lg px-3 py-2 text-left hover:bg-slate-100 aria-pressed:bg-slate-100"
                  onClick={() => {
                    setPreview(null);
                    setError("");
                    setSelected({ id: log._id });
                  }}>
                  <time dateTime={log.createdAt} title={new Date(log.createdAt).toLocaleString()} className="block font-medium">
                    {timestamp.format(new Date(log.createdAt)).replace(" at ", ", ")}
                  </time>
                  <span className="block text-xs text-slate-600">{log.operations.length} change(s)</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section aria-label="Version preview" className="flex min-h-0 min-w-0 flex-auto flex-col gap-3 overflow-y-auto p-6">
          {!selected && <p className="m-auto text-center text-slate-600">Select a point in history to preview it.</p>}
          {error && <p role="alert" className="panel-error">{error}</p>}
          {selected && preview === null && !error && <p role="status" className="text-slate-600">Loading preview...</p>}
          {preview !== null && (
            <>
              <pre aria-label="Snapshot preview" className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-['JetBrains_Mono',monospace] text-xs/4.5 whitespace-pre-wrap [overflow-wrap:anywhere]">
                {preview || <i className="text-slate-600">(empty)</i>}
              </pre>
              <button className="panel-primary self-start" disabled={restoring} onClick={restore}>
                {restoring ? "Restoring..." : "Restore this version"}
              </button>
            </>
          )}
        </section>
      </div>
    </EditorDialog>
  );
}
