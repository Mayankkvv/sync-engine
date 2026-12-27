import { useState } from "react";
import Workspace from "./components/Workspace";
import Login from "./components/Login";
import ResetPassword from "./components/ResetPassword";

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

  return <Workspace user={user} token={token} onLogout={handleLogout} />;
}

export default App;
