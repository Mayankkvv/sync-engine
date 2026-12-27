import { useEffect, useState } from "react";

import EditorDialog from "./EditorDialog";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/documents";

function normalizeId(value) {
  if (!value) return "";
  const id = typeof value === "object" ? value._id || value.id : value;
  return id ? String(id) : "";
}

function SharePanel({ documentId, token, currentUserId, onClose }) {
  const [owner, setOwner] = useState(null);
  const [collaborators, setCollaborators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [email, setEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [serverIsOwner, setServerIsOwner] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadDocument() {
      try {
        const res = await fetch(`${API_URL}/${documentId}`, {
          signal: controller.signal,
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          throw new Error(`Server responded with status ${res.status}`);
        }
        const data = await res.json();
        setOwner(data.owner);
        setCollaborators(data.collaborators || []);
        setServerIsOwner(typeof data.isOwner === "boolean" ? data.isOwner : null);
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadDocument();
    return () => controller.abort();
  }, [documentId, token]);

  const ownerId = normalizeId(owner);
  const isOwner =
    typeof serverIsOwner === "boolean"
      ? serverIsOwner
      : Boolean(ownerId && ownerId === normalizeId(currentUserId));

  async function handleInvite(e) {
    e.preventDefault();
    setError(null);
    setInviting(true);

    try {
      const res = await fetch(`${API_URL}/${documentId}/collaborators`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setCollaborators(data.collaborators);
      setEmail("");
    } catch (err) {
      setError(err.message);
    } finally {
      setInviting(false);
    }
  }

  async function handleRemove(collaboratorId) {
    setError(null);
    setRemoving(collaboratorId);
    try {
      const res = await fetch(`${API_URL}/${documentId}/collaborators/${collaboratorId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error(`Server responded with status ${res.status}`);
      }
      setCollaborators((prev) => prev.filter((c) => normalizeId(c) !== normalizeId(collaboratorId)));
    } catch (err) {
      setError(err.message);
    } finally {
      setRemoving(null);
    }
  }

  const busy = inviting || removing !== null;
  return (
    <EditorDialog title="Share" onClose={onClose}>
      {loading && <p role="status" className="text-slate-600">Loading...</p>}
      {owner && (isOwner ? (
        <>
          <p className="text-xs text-slate-600">Owned by you</p>
          <form onSubmit={handleInvite} className="flex items-center gap-2">
            <input type="email" required aria-label="Invite by email" placeholder="Invite by email"
              value={email} onChange={event => setEmail(event.target.value)} disabled={busy}
              className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 placeholder:text-slate-600 focus:border-blue-600 focus:ring-2 focus:ring-blue-600 focus:outline-none" />
            <button type="submit" disabled={busy} className="panel-primary">
              {inviting ? "Inviting..." : "Invite"}
            </button>
          </form>
        </>
      ) : (
        <div className="space-y-1 text-xs">
          <p className="font-medium [overflow-wrap:anywhere]">Owned by {owner.name}</p>
          <p className="text-slate-600">Only the owner can invite or remove collaborators.</p>
        </div>
      ))}
      {error && <p role="alert" className="panel-error">{error}</p>}
      {!loading && owner && (
        <section className="space-y-2 border-t border-slate-200 pt-1">
          <h3 className="font-semibold" aria-live="polite">People with access ({collaborators.length})</h3>
          {collaborators.length === 0 && <p className="text-slate-600">No one else has access yet.</p>}
          <ul className="divide-y divide-slate-200">
            {collaborators.map(person => {
              const id = normalizeId(person);
              return (
                <li key={id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium" title={person.name}>{person.name}</p>
                    <p className="truncate text-xs text-slate-600" title={person.email}>{person.email}</p>
                  </div>
                  {isOwner && (
                    <button className="min-h-9 shrink-0 rounded-lg px-2 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-800"
                      disabled={busy} aria-label={`Remove ${person.name}`} onClick={() => handleRemove(id)}>
                      {removing === id ? "Removing..." : "Remove"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </EditorDialog>
  );
}

export default SharePanel;
