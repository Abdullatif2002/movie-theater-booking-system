
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { API_BASE } from "../config/api";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [customer, setCustomer] = useState<{ full_name?: string; role?: string; avatar_url?: string | null } | null>(null);
  const location = useLocation();

  useEffect(() => {
    let active = true;
    try {
      const stored = JSON.parse(sessionStorage.getItem("cinemax_user") || "null");
      setCustomer(stored?.role === "customer" ? stored : null);
      const token = sessionStorage.getItem("cinemax_token");
      if (stored?.role === "customer" && token) {
        fetch(`${API_BASE}/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }).then(async response => {
          if (!response.ok) return;
          const payload = await response.json();
          if (!active || !payload.user) return;
          const updated = { ...stored, full_name: payload.user.full_name, email: payload.user.email, avatar_url: payload.user.avatar_url || null };
          sessionStorage.setItem("cinemax_user", JSON.stringify(updated));
          setCustomer(updated);
        }).catch(() => undefined);
      }
    } catch {
      setCustomer(null);
    }
    return () => { active = false; };
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const syncCustomer = () => {
      try {
        const stored = JSON.parse(sessionStorage.getItem("cinemax_user") || "null");
        setCustomer(stored?.role === "customer" ? stored : null);
      } catch { setCustomer(null); }
    };
    window.addEventListener("cinemax:user-updated", syncCustomer);
    return () => window.removeEventListener("cinemax:user-updated", syncCustomer);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  const linkClass = "rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/[0.06] hover:text-white";

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#08080b]/90 backdrop-blur-2xl">
      <nav className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-4 sm:px-8 lg:px-10" aria-label="Main navigation">
        <Link to="/" className="group flex items-center gap-3" aria-label="CINEMAX home">
          <span className="text-[25px] font-black tracking-[-0.07em] text-white">CINE<span className="text-red-500">MAX</span></span>
          <span className="hidden border-l border-white/15 pl-3 text-[9px] font-semibold uppercase leading-4 tracking-[0.3em] text-zinc-500 sm:block">The cinema<br />experience</span>
        </Link>

        <div className="hidden items-center gap-2 md:flex">
          <Link to="/#home" className={linkClass}>Home</Link>
          <Link to="/#movies" className={linkClass}>Movies</Link>
          <Link to="/corporate-screening" className={linkClass}>Corporate Screening</Link>
          <Link to="/#contact" className={linkClass}>Contact</Link>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {customer ? (
            <Link
              to="/account"
              className="inline-flex min-h-14 items-center justify-center gap-3 whitespace-nowrap rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold leading-none text-white transition hover:border-red-500/40 hover:bg-white/[0.07]"
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-red-500/40 bg-red-600 text-xs font-black leading-none">
                {customer.avatar_url ? (
                  <img
                    src={customer.avatar_url}
                    alt=""
                    className="block h-full w-full object-cover"
                  />
                ) : (
                  customer.full_name?.charAt(0).toUpperCase() || "C"
                )}
              </span>
              <span className="inline-flex items-center leading-none">
                {customer.full_name || "My Account"}
              </span>
            </Link>
          ) : (
            <Link to="/customer/login" className="rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-zinc-200 transition hover:border-red-500/50 hover:text-white">Customer Login</Link>
          )}
          <Link to="/corporate-screening" className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-red-950/30 transition hover:-translate-y-0.5 hover:bg-red-500">
            Private Screening <span className="ml-2" aria-hidden="true">↗</span>
          </Link>
        </div>

        <button type="button" className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-white transition hover:bg-white/10 md:hidden" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 6 12 12M18 6 6 18" /></svg> : <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 7h16M4 12h16M4 17h16" /></svg>}
        </button>
      </nav>

      {menuOpen && (
        <div className="border-t border-white/10 bg-[#0d0d12] px-5 py-4 md:hidden">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-1">
            <Link to="/" className={linkClass}>Home</Link>
            <Link to="/#movies" className={linkClass}>Movies</Link>
            <Link to="/corporate-screening" className={linkClass}>Corporate Screening</Link>
            <Link to="/#contact" className={linkClass}>Contact</Link>
            {customer ? <Link to="/account" className={linkClass}>My Account · {customer.full_name || "Customer"}</Link> : <Link to="/customer/login" className={linkClass}>Customer Login</Link>}
            <Link to="/corporate-screening" className="mt-2 rounded-xl bg-red-600 px-4 py-3 text-center text-sm font-bold text-white">Private Screening</Link>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
