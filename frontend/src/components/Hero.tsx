import { Link } from "react-router-dom";

function Hero() {
  return (
    <section id="home" className="cinema-hero relative isolate flex min-h-[620px] items-center overflow-hidden border-b border-white/[0.07] sm:min-h-[680px]">
      <div className="absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=2200&q=85')" }} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#08080b] via-[#08080b]/90 to-[#08080b]/35" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#08080b] via-transparent to-[#08080b]/35" />
      <div className="mx-auto w-full max-w-[1440px] px-5 py-20 sm:px-8 lg:px-10">
        <div className="max-w-4xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.22em] text-red-300">
            <span className="h-2 w-2 rounded-full bg-red-500 shadow-[0_0_12px_#ef4444]" /> Welcome to CINEMAX
          </div>
          <h1 className="max-w-4xl text-5xl font-black leading-[1.02] tracking-[-0.055em] text-white sm:text-6xl md:text-7xl lg:text-[88px]">
            Stories that move you.
            <span className="mt-2 block text-red-500">Experience the magic.</span>
          </h1>
          <p className="mt-7 max-w-2xl text-base leading-8 text-zinc-300 sm:text-lg">
            Discover your next favourite movie, choose your seats and make your next cinema visit unforgettable.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href="#movies" className="inline-flex items-center gap-3 rounded-xl bg-red-600 px-7 py-4 text-sm font-bold text-white shadow-xl shadow-red-950/40 transition hover:-translate-y-1 hover:bg-red-500">Explore movies <span aria-hidden="true">→</span></a>
            <Link to="/corporate-screening" className="inline-flex items-center rounded-xl border border-white/20 bg-white/[0.06] px-7 py-4 text-sm font-semibold text-white backdrop-blur transition hover:border-white/40 hover:bg-white/10">Plan a private screening</Link>
          </div>
          <div className="mt-14 grid max-w-xl grid-cols-3 gap-5 border-t border-white/15 pt-6">
            {[["BIG SCREEN", "Immersive experience"], ["GREAT STORIES", "Your next favourite"], ["EASY BOOKING", "Choose your own seat"]].map(([title, detail]) => (
              <div key={title}><p className="text-[10px] font-black tracking-[0.16em] text-red-400 sm:text-xs">{title}</p><p className="mt-2 text-xs leading-5 text-zinc-400 sm:text-sm">{detail}</p></div>
            ))}
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-8 right-10 hidden items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/40 lg:flex"><span className="h-px w-12 bg-red-500/70" /> Your cinema starts here</div>
    </section>
  );
}

export default Hero;
