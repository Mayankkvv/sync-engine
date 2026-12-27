import { useCallback, useEffect, useState } from "react";
import NavBar from "./NavBar";
import Sidebar from "./Sidebar";
import DocumentEditor from "./DocumentEditor";
import Welcome from "./Welcome";
import "./workspace.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api/documents";

async function request(token, path = "", method = "GET", data) {
  const response = await fetch(API + path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(data && { "Content-Type": "application/json" }),
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error(`Server responded with status ${response.status}`);
  return response.json();
}

export default function Workspace({ user, token, onLogout }) {
  const [documents, setDocuments] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selected = documents.find(doc => doc._id === selectedId);
  const closeDrawer = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    function closeOnDesktop() {
      if (desktop.matches) setOpen(false);
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  useEffect(() => {
    let cancelled = false;
    request(token)
      .then(list => { if (!cancelled) setDocuments(list); })
      .catch(err => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token]);

  function select(id) {
    setSelectedId(id);
    setOpen(false);
  }

  async function change(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function create(template = "blank") {
    return change(async () => {
      const doc = await request(token, "", "POST", { template, title: "Untitled Document", content: "" });
      setDocuments(list => [doc, ...list]);
      select(doc._id);
    });
  }

  function rename(id, title) {
    return change(async () => {
      const updated = await request(token, "/" + id, "PUT", { title });
      setDocuments(list => list.map(doc => doc._id === id ? updated : doc));
    });
  }

  function remove(id) {
    return change(async () => {
      await request(token, "/" + id, "DELETE");
      setDocuments(list => list.filter(doc => doc._id !== id));
      setSelectedId(current => current === id ? null : current);
    });
  }

  return (
    <div className="workspace flex h-dvh flex-col bg-[#F1F5F9] text-sm text-slate-800 antialiased">
      <title>{selected ? selected.title + " — Sync Engine" : "Sync Engine"}</title>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono&display=swap" />
      <NavBar user={user} onLogout={onLogout} onMenuClick={() => setOpen(true)} editing={!!selected} drawerOpen={open}
        synced={!selected && !loading && !busy && !error} />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <Sidebar documents={documents} selectedId={selectedId} currentUserId={user.id}
          loading={loading} busy={busy} error={error} open={open} onClose={closeDrawer}
          onCreate={create} onRename={rename} onDelete={remove} onSelect={select} />
        <div inert={open} className="flex min-w-0 flex-1">
          {selected ? (
            <DocumentEditor key={selectedId} documentId={selectedId} title={selected.title}
              token={token} userName={user.name} currentUserId={user.id} />
          ) : (
            <Welcome onCreate={create} disabled={busy || loading} error={error} />
          )}
        </div>
        {error && !open && <p role="alert" className="absolute inset-x-4 bottom-4 rounded-lg bg-red-50 p-3 text-red-800 md:hidden">{error}</p>}
      </div>
    </div>
  );
}
