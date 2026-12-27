import { useEffect, useRef, useState } from "react";

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(" ");
  const first = parts[0]?.[0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

function NavBar({ user, onLogout, onMenuClick, synced }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <nav className="flex h-14 shrink-0 items-center justify-between px-4 bg-white border-b border-slate-200">
      <div className="flex items-center gap-2">
        <button
          onClick={onMenuClick}
          className="md:hidden grid size-10 place-items-center rounded-lg border border-slate-200"
          aria-label="Open sidebar"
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

      <div className="relative flex items-center gap-3" ref={menuRef}>
        {synced && (
          <span className="hidden sm:flex items-center gap-1 rounded-full border border-emerald-600/20 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800">
            <span className="size-2 rounded-full bg-emerald-600 motion-safe:animate-pulse" /> Synced
          </span>
        )}
        <button
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="Account menu"
          aria-expanded={menuOpen}
          className="relative size-10 rounded-full bg-slate-800 text-white font-semibold hover:bg-slate-700 transition-colors"
        >
          {getInitials(user.name)}
          {synced && <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-white bg-emerald-600" />}
        </button>

        {menuOpen && (
          <div className="absolute top-full right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-50">
            <div className="px-3 py-2 border-b border-slate-100">
              <p className="text-sm font-medium text-slate-800 truncate">{user.name}</p>
              <p className="text-xs text-slate-500 truncate">{user.email}</p>
            </div>
            <button
              onClick={onLogout}
              className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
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
