
import { useEffect, useMemo, useState } from "react";
import { Route, Routes, Link, useLocation } from "react-router-dom";
import "./App.css";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import MovieCard from "./components/MovieCard";
import MovieDetails from "./pages/MovieDetails";
import SeatSelection from "./pages/SeatSelection";
import BookingSummary from "./pages/BookingSummary";
import BookingConfirmation from "./pages/BookingConfirmation";
import CorporateScreening from "./pages/CorporateScreening";
import StaffLogin from "./pages/StaffLogin";
import CustomerLogin from "./pages/CustomerLogin";
import CustomerRegister from "./pages/CustomerRegister";
import CustomerAccount from "./pages/CustomerAccount";
import CorporateScreeningManagement from "./pages/CorporateScreeningManagement";
import AdminDashboard from "./pages/AdminDashboard";
import StaffDashboard from "./pages/StaffDashboard";
import { API_BASE } from "./config/api";

export interface Movie {
  movie_id: number;
  title: string;
  description: string;
  duration: number;
  poster_image: string | null;
}

function ScrollToHash() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const targetId = decodeURIComponent(location.hash.slice(1));
      window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } else if (location.pathname !== "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [location.pathname, location.hash]);

  return null;
}

function HomePage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [backendConnected, setBackendConnected] = useState(false);

  useEffect(() => {
    const loadMovies = async () => {
      try {
        setLoading(true);
        setError("");

        const [healthResponse, moviesResponse] = await Promise.all([
          fetch(`${API_BASE}/health`),
          fetch(`${API_BASE}/movies`),
        ]);

        if (!healthResponse.ok || !moviesResponse.ok) {
          throw new Error("Unable to connect to the movie service.");
        }

        const movieData: Movie[] = await moviesResponse.json();

        setMovies(movieData);
        setBackendConnected(true);
      } catch (err) {
        console.error("API error:", err);
        setBackendConnected(false);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load movies."
        );
      } finally {
        setLoading(false);
      }
    };

    loadMovies();
  }, []);

  const filteredMovies = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    if (!query) return movies;

    return movies.filter(
      (movie) =>
        movie.title.toLowerCase().includes(query) ||
        movie.description.toLowerCase().includes(query)
    );
  }, [movies, searchTerm]);

  return (
    <div className="min-h-screen bg-[#09090d] text-white">
      <Navbar />
      <Hero />

      <main
        id="movies"
        className="w-full px-5 py-12 sm:px-6 lg:px-8 xl:px-10"
      >
        <div className="mb-8 rounded-2xl border border-white/[0.07] bg-[#111116] p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-red-500">
                Find your next experience
              </p>

              <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
                Now <span className="text-red-500">Showing</span>
              </h2>

              <p className="mt-2 text-sm text-zinc-400">
                Discover movies currently available at CINEMAX.
              </p>
            </div>

            <div className="w-full lg:max-w-[380px]">
              <label
                htmlFor="movie-search"
                className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                Find a movie
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#09090d] px-4 py-3.5 transition focus-within:border-red-500/70">
                <svg
                  className="h-5 w-5 shrink-0 text-zinc-500"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-4-4" />
                </svg>

                <input
                  id="movie-search"
                  type="search"
                  placeholder="Search by movie title..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
                />

                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="shrink-0 text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-5">
            <p className="text-sm text-zinc-400">
              {loading
                ? "Loading movies..."
                : `${filteredMovies.length} ${
                    filteredMovies.length === 1 ? "movie" : "movies"
                  } available`}
            </p>

            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  backendConnected ? "bg-emerald-500" : "bg-red-500"
                }`}
              />

              <span className="text-xs font-medium text-zinc-400">
                {backendConnected ? "Service online" : "Service unavailable"}
              </span>
            </div>
          </div>
        </div>

        {loading && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-[430px] animate-pulse rounded-2xl bg-white/[0.05]"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-12 text-center">
            <h3 className="text-lg font-bold">Unable to load movies</h3>
            <p className="mt-2 text-sm text-zinc-400">{error}</p>
          </div>
        )}

        {!loading && !error && filteredMovies.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filteredMovies.map((movie) => (
              <MovieCard key={movie.movie_id} movie={movie} />
            ))}
          </div>
        )}

        {!loading && !error && filteredMovies.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-16 text-center">
            <h3 className="text-xl font-bold">No movies found</h3>

            <p className="mt-2 text-sm text-zinc-400">
              Try searching with another movie title.
            </p>

            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="mt-5 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold transition hover:bg-red-500"
            >
              Clear search
            </button>
          </div>
        )}
        <section id="experience" className="mx-auto mt-20 max-w-[1440px] scroll-mt-28">
          <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#17131a] to-[#0e0e13] p-7 sm:p-10">
              <p className="text-[11px] font-black uppercase tracking-[0.24em] text-red-400">More than a movie</p>
              <h2 className="mt-4 max-w-xl text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">Make room for a story worth remembering.</h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-zinc-400">Pick a movie, find a screening that works for you and reserve your seats in just a few steps.</p>
              <a href="#movies" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-red-400 transition hover:text-red-300">Find your next movie <span aria-hidden="true">→</span></a>
            </div>
            <div className="rounded-3xl border border-red-500/20 bg-[radial-gradient(circle_at_top_right,rgba(220,38,38,0.2),transparent_55%),#121116] p-7 sm:p-10">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-600/15 text-2xl text-red-400" aria-hidden="true">✦</div>
              <p className="text-[11px] font-black uppercase tracking-[0.24em] text-red-400">Your event. Your cinema.</p>
              <h2 className="mt-3 text-2xl font-black text-white">Private & corporate screenings</h2>
              <p className="mt-3 text-sm leading-7 text-zinc-400">Bring your team, friends or organisation together for a private cinema experience.</p>
              <Link to="/corporate-screening" className="mt-6 inline-flex rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-500">Explore private screening <span className="ml-2" aria-hidden="true">↗</span></Link>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {[
              ["01", "Discover", "Browse the movies currently available at CINEMAX."],
              ["02", "Choose", "Select a screening and pick the seats you prefer."],
              ["03", "Enjoy", "Complete your booking and get ready for the big screen."]
            ].map(([number, title, description]) => (
              <div key={number} className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-6">
                <p className="text-xs font-black tracking-[0.2em] text-red-500">{number}</p>
                <h3 className="mt-4 text-lg font-bold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-400">{description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer
        id="contact"
        className="border-t border-white/10 bg-black/40"
      >
        <div className="flex w-full flex-col gap-3 px-5 py-8 text-sm text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 xl:px-10">
          <p>
            <span className="font-black text-white">
              CINE<span className="text-red-500">MAX</span>
            </span>
            {" "}· Your cinema experience.
          </p>

          <p>Movie Theater Booking System</p>
        </div>
      </footer>
    </div>
  );
}

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090d] px-5 text-center text-white">
      <h1 className="text-6xl font-black text-red-500">404</h1>
      <p className="mt-4 text-xl font-bold">Page not found</p>

      <Link
        to="/"
        className="mt-6 rounded-lg bg-red-600 px-6 py-3 font-semibold hover:bg-red-500"
      >
        Back to Home
      </Link>
    </div>
  );
}

function App() {
  return (
    <>
    <ScrollToHash />
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/corporate-screening"
       element={<CorporateScreening />}
      />
      <Route
        path="/movies/:movieId"
        element={<MovieDetails />}
      />
      <Route path="/staff/login" element={<StaffLogin />} />
      <Route path="/customer/login" element={<CustomerLogin />} />
      <Route path="/customer/register" element={<CustomerRegister />} />
      <Route path="/account" element={<CustomerAccount />} />
      <Route path="/admin/*" element={<AdminDashboard />}/>

     <Route path="/staff" element={<StaffDashboard />} />
      <Route path="/staff/corporate-screening" element={<CorporateScreeningManagement />}/>

      <Route
        path="/showtimes/:showtimeId/seats"
        element={<SeatSelection />}
      />
      <Route
  path="/booking-summary/:showtimeId"
  element={<BookingSummary />}
/>

<Route
  path="/booking-confirmation/:bookingId"
  element={<BookingConfirmation />}
/>

      <Route path="*" element={<NotFound />} />
    </Routes>
    </>
  );
}

export default App;
