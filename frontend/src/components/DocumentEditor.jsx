import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { closeSearchPanel, openSearchPanel } from "@codemirror/search";
import { EditorView } from "@codemirror/view";
import { computeOperation } from "../utils/diff";
import {
  insertOperation,
  deleteOperation,
  undeleteOperation,
  toText,
  visibleIdAt,
  visibleIndexOfId,
} from "../utils/crdt";
import { cursorField, setCursorsEffect, colorForUserId } from "../utils/cursorExtension";
import HistoryPanel from "./HistoryPanel";
import SharePanel from "./SharePanel";
import StatusIndicator from "./StatusIndicator";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/documents";
const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:5000";

function connectionColor(status) {
  if (status.startsWith("Connected")) return "green";
  if (status.startsWith("Connecting")) return "yellow";
  return "red";
}

const extensions = [
  cursorField,
  EditorView.contentAttributes.of({ "aria-label": "Plain-text document content", spellcheck: "false" }),
];
const basicSetup = { foldGutter: false };

function DocumentEditor({ documentId, title, token, userName, currentUserId }) {
  const [content, setContent] = useState("");
  const [loaded, setLoaded] = useState(false);
  const readyRef = useRef(false);
  const outstandingRef = useRef(0);
  const [status, setStatus] = useState("Loading...");
  const [saveStatus, setSaveStatus] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState(new Map());
  const [showHistory, setShowHistory] = useState(false);
  const [showShare, setShowShare] = useState(false);

  const socketRef = useRef(null);
  const charactersRef = useRef([]);
  const pendingOpsRef = useRef([]);
  const reconnectTimeoutRef = useRef(null);
  const typingTimeoutsRef = useRef({});
  const siteIdRef = useRef(crypto.randomUUID());
  const counterRef = useRef(0);
  const viewRef = useRef(null);
  const applyingRemoteRef = useRef(false);
  const remoteCursorsRef = useRef({});

  useEffect(() => {
    function handleSearch(event) {
      const view = viewRef.current;
      if (!view || event.defaultPrevented || view.dom.closest("[inert]") ||
          document.querySelector("dialog[open], #account-menu") ||
          event.target.closest?.("aside input")) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
        event.preventDefault();
        openSearchPanel(view);
      } else if (event.key === "Escape" && closeSearchPanel(view)) {
        event.preventDefault();
      }
    }
    document.addEventListener("keydown", handleSearch);
    return () => document.removeEventListener("keydown", handleSearch);
  }, []);

  function updateCursorDecorations() {
    const view = viewRef.current;
    if (!view) return;

    const docLength = view.state.doc.length;
    const cursors = Object.values(remoteCursorsRef.current).map((cursor) => ({
      ...cursor,
      position: Math.min(cursor.position, docLength),
    }));

    view.dispatch({ effects: setCursorsEffect.of(cursors) });
  }

  function dispatchRemoteChange(from, to, insert) {
    const view = viewRef.current;
    if (!view) return;

    applyingRemoteRef.current = true;
    view.dispatch({ changes: { from, to, insert } });
    applyingRemoteRef.current = false;
  }

  const applyRemoteOperation = useEffectEvent((op) => {
    if (op.kind === "insert") {
      insertOperation(charactersRef.current, op.character);
      const index = visibleIndexOfId(charactersRef.current, op.character.id);
      if (index !== -1) {
        dispatchRemoteChange(index, index, op.character.char);
      }
    } else if (op.kind === "delete") {
      const index = visibleIndexOfId(charactersRef.current, op.id);
      deleteOperation(charactersRef.current, op.id);
      if (index !== -1) {
        dispatchRemoteChange(index, index + 1, "");
      }
    } else if (op.kind === "undelete") {
      undeleteOperation(charactersRef.current, op.id);
      const index = visibleIndexOfId(charactersRef.current, op.id);
      const character = charactersRef.current.find((c) => c.id === op.id);
      if (index !== -1 && character) {
        dispatchRemoteChange(index, index, character.char);
      }
    }
  });

  const handleCursor = useCallback((update) => {
    const socket = socketRef.current;
    if (update.selectionSet && !applyingRemoteRef.current && socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: "cursor", documentId, position: update.state.selection.main.head }));
    }
  }, [documentId]);

  useEffect(() => {
    let cancelled = false;
    const timers = typingTimeoutsRef.current;

    function connect() {
      if (cancelled) return;

      const socket = new WebSocket(WS_URL);
      socketRef.current = socket;
      setStatus("Connecting...");

      socket.onopen = async () => {
        if (cancelled) return;

        socket.send(
          JSON.stringify({ type: "join", documentId, token, userId: siteIdRef.current, name: userName })
        );

        setStatus("Loading...");
        let latestDoc;
        try {
          const res = await fetch(`${API_URL}/${documentId}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (cancelled || socket.readyState !== WebSocket.OPEN) return;
          if (!res.ok) {
            setStatus([401, 403, 404].includes(res.status) ? "Not authorized" : `Server error (${res.status})`);
            return;
          }
          latestDoc = await res.json();
        } catch {
          if (!cancelled && socket.readyState === WebSocket.OPEN) setStatus("Server error");
          return;
        }
        if (cancelled || socket.readyState !== WebSocket.OPEN) return;
        charactersRef.current = latestDoc.characters || [];
        readyRef.current = true;
        setLoaded(true);

        const queued = pendingOpsRef.current;
        pendingOpsRef.current = [];

        for (const op of queued) {
          if (op.kind === "insert") {
            insertOperation(charactersRef.current, op.character);
          } else if (op.kind === "delete") {
            deleteOperation(charactersRef.current, op.id);
          }
        }

        setContent(toText(charactersRef.current));
        setStatus("Connected");
        setSaveStatus("saved");

        if (queued.length > 0) {
          outstandingRef.current++;
          setSaveStatus("saving");
          socket.send(JSON.stringify({ type: "crdtOps", documentId, operations: queued }));
        }
      };

      socket.onmessage = (event) => {
        if (cancelled) return;
        const data = JSON.parse(event.data);

        if (data.type === "error") {
          readyRef.current = false;
          setStatus(data.message.startsWith("Not authorized") ? "Not authorized" : data.message);
          return;
        }

        if (data.type === "saved") {
          outstandingRef.current = Math.max(0, outstandingRef.current - 1);
          if (!outstandingRef.current) setSaveStatus("saved");
        }

        if (data.type === "crdtOps") {
          for (const op of data.operations) {
            applyRemoteOperation(op);
          }
          setContent(toText(charactersRef.current));
        }

        if (data.type === "presence") {
          setOnlineUsers(data.users);

          const onlineIds = new Set(data.users.map((u) => u.userId));
          for (const id of Object.keys(remoteCursorsRef.current)) {
            if (!onlineIds.has(id)) {
              delete remoteCursorsRef.current[id];
            }
          }
          updateCursorDecorations();
        }

        if (data.type === "typing") {
          setTypingUsers((prev) => {
            const updated = new Map(prev);
            updated.set(data.userId, data.name);
            return updated;
          });

          if (typingTimeoutsRef.current[data.userId]) {
            clearTimeout(typingTimeoutsRef.current[data.userId]);
          }

          typingTimeoutsRef.current[data.userId] = setTimeout(() => {
            setTypingUsers((prev) => {
              const updated = new Map(prev);
              updated.delete(data.userId);
              return updated;
            });
          }, 2000);
        }

        if (data.type === "cursor") {
          remoteCursorsRef.current[data.userId] = {
            name: data.name,
            color: colorForUserId(data.userId),
            position: data.position,
          };
          updateCursorDecorations();
        }
      };

      socket.onclose = () => {
        if (cancelled) return;
        readyRef.current = false;
        outstandingRef.current = 0;
        setSaveStatus(null);
        setOnlineUsers([]);
        setTypingUsers(new Map());
        remoteCursorsRef.current = {};
        updateCursorDecorations();
        setStatus("Disconnected — retrying...");
        reconnectTimeoutRef.current = setTimeout(() => connect(), 2000);
      };
    }

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      for (const timeoutId of Object.values(timers)) {
        clearTimeout(timeoutId);
      }
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [documentId, token, userName]);

  const handleChange = useCallback((newText) => {
    if (applyingRemoteRef.current) return;

    const oldText = toText(charactersRef.current);
    const diff = computeOperation(oldText, newText);
    const outgoingOps = [];

    for (let i = 0; i < diff.deleteCount; i++) {
      const id = visibleIdAt(charactersRef.current, diff.position);
      if (id) {
        deleteOperation(charactersRef.current, id);
        outgoingOps.push({ kind: "delete", id });
      }
    }

    let afterId =
      diff.position === 0 ? null : visibleIdAt(charactersRef.current, diff.position - 1);

    for (const char of diff.insertText) {
      const id = `${siteIdRef.current}-${++counterRef.current}`;
      const character = { id, char, afterId, deleted: false };
      insertOperation(charactersRef.current, character);
      outgoingOps.push({ kind: "insert", character });
      afterId = character.id;
    }

    setContent(toText(charactersRef.current));

    const socket = socketRef.current;
    if (readyRef.current && socket?.readyState === WebSocket.OPEN && outgoingOps.length > 0) {
      outstandingRef.current++;
      setSaveStatus("saving");
      socket.send(JSON.stringify({ type: "crdtOps", documentId, operations: outgoingOps }));
    } else if (outgoingOps.length > 0) {
      pendingOpsRef.current.push(...outgoingOps);
    }
  }, [documentId]);

  return (
    <main className="flex min-w-0 flex-1 flex-col items-center overflow-y-auto p-3 md:p-6">
      <section aria-label="Document editor" className="flex w-full flex-auto flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h1 className="text-lg/6 font-semibold tracking-[-0.01em] [overflow-wrap:anywhere]">{title || "Untitled Document"}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowShare(true)}
              className="min-h-9 rounded-lg border border-slate-200 px-3 font-medium hover:bg-slate-100"
            >
              Share
            </button>
            <button
              onClick={() => setShowHistory(true)}
              className="min-h-9 rounded-lg border border-slate-200 px-3 font-medium hover:bg-slate-100"
            >
              History
            </button>
            <StatusIndicator label={status} color={connectionColor(status)} />
            {status === "Connected" && saveStatus && (
              <span role="status" className="text-xs text-slate-600">
                {saveStatus === "saving" ? "Saving..." : "Saved"}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 text-xs text-slate-600 [overflow-wrap:anywhere]">
          <span>
            {onlineUsers.length} online
            {onlineUsers.length > 0 ? `: ${onlineUsers.map((u) => u.name).join(", ")}` : ""}
          </span>
          <span className="italic">
            {typingUsers.size > 0 ? `${Array.from(typingUsers.values()).join(", ")} typing...` : ""}
          </span>
        </div>

        <div className="editor-frame relative min-h-64 flex-1 overflow-hidden rounded-lg border border-slate-200 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600">
          <CodeMirror
            value={content}
            className="absolute inset-0"
            height="100%"
            readOnly={!loaded || !/^(Connected|Disconnected|Connecting|Loading)/.test(status)}
            basicSetup={basicSetup}
            onUpdate={handleCursor}
            extensions={extensions}
            onChange={handleChange}
            onCreateEditor={(view) => {
              viewRef.current = view;
            }}
          />
        </div>
      </section>

      {showHistory && (
        <HistoryPanel documentId={documentId} token={token} onClose={() => setShowHistory(false)} />
      )}

      {showShare && (
        <SharePanel
          documentId={documentId}
          token={token}
          currentUserId={currentUserId}
          onClose={() => setShowShare(false)}
        />
      )}
    </main>
  );
}

export default DocumentEditor;
