import { useLayoutEffect, useState } from "react";

const key = "sync-engine-theme";
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

function readTheme() {
  const saved = localStorage.getItem(key);
  return saved === "dark" || saved === "light" ? saved : systemDark.matches ? "dark" : "light";
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(readTheme);
  const dark = theme === "dark";
  const next = dark ? "light" : "dark";

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useLayoutEffect(() => {
    function refresh() {
      setTheme(readTheme());
    }
    window.addEventListener("storage", refresh);
    systemDark.addEventListener("change", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      systemDark.removeEventListener("change", refresh);
    };
  }, []);

  return (
    <button
      type="button"
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      onClick={() => {
        localStorage.setItem(key, next);
        setTheme(next);
      }}
      className="flex h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-surface text-ink transition-colors hover:bg-highlight focus-visible:outline-2 focus-visible:outline-link sm:px-3"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
          </>
        ) : (
          <path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z" />
        )}
      </svg>
      <span className="hidden text-sm font-medium tracking-normal sm:inline">
        {dark ? "Light mode" : "Dark mode"}
      </span>
    </button>
  );
}
