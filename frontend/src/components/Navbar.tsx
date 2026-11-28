import { Link } from "react-router-dom";

function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#09090d]/90 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <Link to="/" className="text-2xl font-black tracking-tighter">
          CINE<span className="text-red-500">MAX</span>
          <span className="ml-2 align-top text-[9px] font-medium tracking-[0.25em] text-zinc-500">
            CINEMAS
          </span>
        </Link>

        <div className="hidden items-center gap-9 text-sm font-medium text-zinc-400 md:flex">
          <Link to="/" className="transition hover:text-white">
            Home
          </Link>

          <Link to="/#movies" className="transition hover:text-white">
            Movies
          </Link>

          <Link
            to="/corporate-screening"
            className="transition hover:text-white"
          >
            Corporate Screening
          </Link>

          <Link to="/#contact" className="transition hover:text-white">
            Contact
          </Link>
        </div>

        <Link
          to="/corporate-screening"
          className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-bold transition hover:bg-red-500 hover:shadow-lg hover:shadow-red-600/20"
        >
          Private Screening
        </Link>
      </nav>
    </header>
  );
}

export default Navbar;