import { useEffect, useRef, useState } from "react";
import ThemeToggle from "./ThemeToggle";

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(" ");
  const first = parts[0]?.[0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

function NavBar({ user, onLogout, onMenuClick, synced, drawerOpen, editing }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const avatar = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }

    function dismiss(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        avatar.current?.focus();
      }
    }
    if (!menuOpen) return;
    document.addEventListener("pointerdown", handleClickOutside);
    document.addEventListener("focusin", handleClickOutside);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      document.removeEventListener("focusin", handleClickOutside);
      document.removeEventListener("keydown", dismiss);
    };
  }, [menuOpen]);

  return (
    <nav inert={drawerOpen} className="flex h-14 shrink-0 items-center justify-between px-4 bg-surface border-b border-line">
      <div className="flex items-center gap-2">
        <button
          onClick={onMenuClick}
          className="md:hidden grid size-10 place-items-center rounded-lg border border-line"
          id="drawer-toggle"
          aria-controls="doc-sidebar"
          aria-expanded={drawerOpen}
          aria-label="Open document sidebar"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="relative w-7 h-4">
          <span className="absolute size-4 rounded-full bg-slate-500 opacity-90" />
          <span className="absolute size-4 rounded-full bg-blue-600 opacity-90 left-2" />
        </div>
        <span className="text-lg/6 font-semibold tracking-[-0.01em]">Sync Engine</span>
      </div>

      <div className="relative flex items-center gap-2 sm:gap-3" ref={menuRef}>
        {synced && (
          <span className="hidden sm:flex items-center gap-1 rounded-full border border-emerald-600/20 bg-success-bg px-2 py-1 text-xs font-medium text-success">
            <span className="size-2 rounded-full bg-emerald-600 motion-safe:animate-pulse" /> Synced
          </span>
        )}
        <ThemeToggle />
        <button
          onClick={() => setMenuOpen((open) => !open)}
          ref={avatar}
          aria-label={`Account menu for ${user.name}`}
          aria-controls={menuOpen ? "account-menu" : undefined}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          className={`relative rounded-full bg-action text-white hover:bg-action-hover transition-colors aria-expanded:bg-action-hover aria-expanded:ring-2 aria-expanded:ring-link aria-expanded:ring-offset-2 ring-offset-surface ${editing ? "size-9 text-xs font-medium" : "size-10 font-semibold"}`}
        >
          {getInitials(user.name)}
          {synced && <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-surface bg-emerald-600" />}
        </button>

        {menuOpen && (
          <div id="account-menu" role="menu" aria-label="Account" className="absolute top-full right-0 mt-1 w-56 bg-surface rounded-xl shadow-[0_10px_24px_rgba(15,23,42,0.12)] border border-line py-1 z-50">
            <div className="px-3 py-2">
              <p className="text-sm font-medium text-ink truncate">{user.name}</p>
              <p className="text-xs text-muted truncate">{user.email}</p>
            </div>
            <div role="separator" className="my-1 border-t border-line" />
            <button
              role="menuitem"
              onClick={onLogout}
              className="min-h-10 w-full text-left px-3 py-2 font-medium hover:bg-highlight focus-visible:bg-highlight"
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

export default NavBar;
