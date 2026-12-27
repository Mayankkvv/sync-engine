import { useState } from "react";
import Sidebar from "./components/Sidebar";
import DocumentEditor from "./components/DocumentEditor";
import Login from "./components/Login";
import ResetPassword from "./components/ResetPassword";
import NavBar from "./components/NavBar";

function readSession() {
  const storage = sessionStorage.getItem("token") ? sessionStorage : localStorage;
  const token = storage.getItem("token");
  const storedUser = storage.getItem("user");
  if (!token || !storedUser) return {};
  try {
    const user = JSON.parse(storedUser);
    return user ? { token, user } : {};
  } catch {
    return {};
  }
}

function App() {
  const [{ token, user }, setSession] = useState(readSession);
  const [selectedDocumentId, setSelectedDocumentId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [resetToken, setResetToken] = useState(() =>
    new URLSearchParams(window.location.search).get("resetToken")
  );

  function clearSession() {
    for (const storage of [localStorage, sessionStorage]) {
      storage.removeItem("token");
      storage.removeItem("user");
    }
  }

  function handleLogin(newToken, newUser, remember) {
    clearSession();
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("token", newToken);
    storage.setItem("user", JSON.stringify(newUser));
    setSession({ token: newToken, user: newUser });
  }

  function handleLogout() {
    clearSession();
    setSession({});
    setSelectedDocumentId(null);
  }

  function handleResetDone() {
    setResetToken(null);
    window.history.replaceState({}, "", window.location.pathname);
  }

  if (resetToken) {
    return <ResetPassword token={resetToken} onDone={handleResetDone} />;
  }

  if (!token) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="h-screen flex flex-col bg-slate-100">
      <NavBar user={user} onLogout={handleLogout} onMenuClick={() => setSidebarOpen(true)} />

      <div className="flex-1 flex relative overflow-hidden">
        <Sidebar
          token={token}
          currentUserId={user.id}
          selectedDocumentId={selectedDocumentId}
          onSelectDocument={setSelectedDocumentId}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {selectedDocumentId ? (
          <DocumentEditor
            key={selectedDocumentId}
            documentId={selectedDocumentId}
            token={token}
            userName={user.name}
            currentUserId={user.id}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-400 text-sm px-4 text-center">
            Select a document from the sidebar, or create a new one.
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
