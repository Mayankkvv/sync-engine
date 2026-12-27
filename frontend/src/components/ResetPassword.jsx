import { useState } from "react";

import AuthCard, { AuthNotice } from "./AuthCard";
import { inputClass, primaryClass } from "./authStyles";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000/api/documents").replace(
  "/documents",
  ""
);

function PasswordField({ name, label, placeholder, autoFocus = false }) {
  const [visible, setVisible] = useState(false);
  const action = visible ? "Hide" : "Show";

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="font-medium">{label}</label>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          placeholder={placeholder}
          className={inputClass + " pr-14"}
          required
          minLength={8}
          autoFocus={autoFocus}
        />
        <button
          type="button"
          aria-label={`${action} ${label.toLowerCase()}`}
          aria-controls={name}
          onClick={() => setVisible((shown) => !shown)}
          className="absolute inset-y-0 right-0 cursor-pointer rounded-lg px-3 text-xs font-medium text-slate-600 hover:text-slate-800 focus-visible:outline-blue-600"
        >
          {action}
        </button>
      </div>
    </div>
  );
}

function ResetPassword({ token, onDone }) {
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    const fields = new FormData(e.currentTarget);
    const password = fields.get("newPassword");
    if (password !== fields.get("confirmPassword")) {
      setError("Passwords don't match");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard heading="Set a New Password">
      {message ? (
        <div className="flex flex-col gap-4">
          <AuthNotice panel>{message}</AuthNotice>
          <button onClick={onDone} className={primaryClass}>Go to Log In</button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <PasswordField
            name="newPassword"
            label="New password"
            placeholder="At least 8 characters"
            autoFocus
          />
          <PasswordField
            name="confirmPassword"
            label="Confirm new password"
            placeholder="Re-enter new password"
          />
          {error && <AuthNotice error>{error}</AuthNotice>}
          <button type="submit" disabled={loading} className={primaryClass}>
            {loading ? "Please wait..." : "Reset Password"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}

export default ResetPassword;
