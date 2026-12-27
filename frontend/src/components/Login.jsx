import { useState } from "react";

import AuthCard, { AuthNotice } from "./AuthCard";
import { inputClass, primaryClass } from "./authStyles";

const linkClass = "cursor-pointer rounded text-xs font-medium text-blue-600 underline-offset-4 hover:underline focus-visible:outline-blue-600";

const modes = {
  login: {
    heading: "Log In",
    description: "Welcome back. Enter your details to access your workspace.",
    prompt: "Need an account?",
  },
  register: {
    heading: "Create Account",
    description: "Get started with Sync Engine in seconds.",
    prompt: "Already have an account?",
  },
  forgot: {
    heading: "Reset Password",
    description: "Enter your email and we'll send you a link to reset your password.",
  },
};

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000/api/documents").replace(
  "/documents",
  ""
);

function Login({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const [visible, setVisible] = useState(false);
  const [remember, setRemember] = useState(false);
  const resetSent = mode === "forgot" && Boolean(message);
  const { heading, description, prompt } = modes[mode];

  function switchMode(newMode) {
    setMode(newMode);
    setVisible(false);
    setPassword("");
    setError(null);
    setMessage(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (mode === "register" && password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === "forgot" ? "forgot-password" : mode;
      const body = { email };
      if (mode !== "forgot") body.password = password;
      if (mode === "register") body.name = name;

      const res = await fetch(`${API_BASE}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (mode === "forgot" && !res.ok) {
        setError(res.status === 429
          ? "Too many reset requests. Please try again later."
          : "Password reset email is temporarily unavailable. Please try again later.");
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");

      if (mode === "forgot") {
        setMessage(data.message);
        return;
      }
      if (mode === "register") {
        setMessage("Account created. Opening workspace...");
        await new Promise((resolve) => setTimeout(resolve, 900));
      }
      onLogin(data.token, data.user, mode === "login" && remember);
    } catch (err) {
      setMessage(null);
      setError(mode === "forgot" ? "Unable to send reset link. Please try again." : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard heading={heading} description={resetSent ? null : description}>
      {resetSent ? (
        <AuthNotice panel>{message}</AuthNotice>
      ) : (
        <form key={mode} onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mode === "register" && (
            <label className="flex flex-col gap-1">
              <span className="font-medium">Name</span>
              <input className={inputClass} name="name" autoComplete="name" placeholder="Maya Chen"
                value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
            </label>
          )}
          <label className="flex flex-col gap-1">
            <span className="font-medium">Email</span>
            <input className={inputClass} name="email" type="email" autoComplete="email"
              placeholder={mode === "register" ? "ava@syncengine.app" : "maya@syncengine.app"}
               value={email} onChange={(e) => setEmail(e.target.value)}
              required autoFocus={mode !== "register"} />
          </label>
          {mode !== "forgot" && (
            <div>
              <div className="mb-1 flex flex-wrap items-center justify-between">
                <label htmlFor="password" className="font-medium">Password</label>
                {mode === "login" && (
                  <button className={linkClass} type="button" disabled={loading} onClick={() => switchMode("forgot")}>
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input id="password" name="password" type={visible ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className={inputClass + " pr-14"} placeholder={mode === "register" ? "Create a password" : "Enter your password"}
                  value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" onClick={() => setVisible(!visible)}
                  aria-label={visible ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 cursor-pointer rounded-lg px-3 text-xs font-medium text-slate-600 hover:text-slate-800 focus-visible:outline-blue-600">
                  {visible ? "Hide" : "Show"}
                </button>
              </div>
            </div>
          )}
          {mode === "login" && (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
              <input type="checkbox" name="remember" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                className="size-4 accent-slate-800" />
              Keep me signed in
            </label>
          )}
          {error && <AuthNotice error>{error}</AuthNotice>}
          {message && <AuthNotice>{message}</AuthNotice>}
          <button type="submit" disabled={loading} className={primaryClass}>
            {loading ? "Please wait..." : mode === "forgot" ? "Send Reset Link" : heading}
          </button>
        </form>
      )}
      <nav aria-label="Account options" className="mt-4 text-center text-xs text-slate-600">
        {prompt && <span>{prompt} </span>}
        <button type="button" className={linkClass + " min-h-9 p-1"} disabled={loading}
          onClick={() => switchMode(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "Register" : mode === "forgot" ? "Back to log in" : "Log in"}
        </button>
        {mode !== "forgot" && (
          <p className="mt-1 text-slate-600/80">JWT &amp; bcrypt secured • Rate-limited login</p>
        )}
      </nav>
    </AuthCard>
  );
}

export default Login;
