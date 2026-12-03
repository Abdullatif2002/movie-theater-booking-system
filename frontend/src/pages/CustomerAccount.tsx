import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

type Booking = {
  booking_id: number; showtime_id: number; created_at: string; payment_status: string;
  total_amount_cents: number | string | null; currency: string; paid_at: string | null;
  expires_at: string | null; movie_title: string; screening_time: string;
  cinema_name: string; cinema_location: string; room_name: string;
  seats: Array<{ seat_id: number; row_label: string; seat_number: number; ticket_type_code: string | null }>;
};

const statusStyle: Record<string, string> = {
  paid: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  pending_payment: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  cancelled: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  expired: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  failed: "bg-red-500/10 text-red-300 border-red-500/20",
};

export default function CustomerAccount() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const user = (() => {
    try { return JSON.parse(sessionStorage.getItem("cinemax_user") || "null") as { full_name?: string; email?: string } | null; }
    catch { return null; }
  })();

  useEffect(() => {
    const token = sessionStorage.getItem("cinemax_token");
    if (!token || !user) { navigate("/customer/login", { replace: true, state: { from: "/account" } }); return; }
    let active = true;
    fetch("http://localhost:3000/api/bookings/my", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load bookings.");
        if (active) setBookings(data.bookings || []);
      })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : "Unable to load bookings."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [navigate]);

  const money = (cents: number | string | null, currency: string) => `${((Number(cents) || 0) / 100).toFixed(2)} ${String(currency || "EUR").toUpperCase()}`;
  const signOut = () => { sessionStorage.removeItem("cinemax_token"); sessionStorage.removeItem("cinemax_user"); navigate("/", { replace: true }); };

  return <div className="min-h-screen bg-[#09090d] text-white"><Navbar />
    <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#19131a] to-[#111116] p-7 sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[.25em] text-red-400">Customer account</p>
        <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><h1 className="text-3xl font-black sm:text-4xl">Welcome, {user?.full_name || "movie lover"}</h1><p className="mt-2 text-sm text-zinc-400">{user?.email}</p></div>
          <button onClick={signOut} className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-zinc-200 hover:bg-white/5">Sign out</button>
        </div>
      </div>
      <div className="mt-10 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-red-400">Your activity</p><h2 className="mt-2 text-2xl font-black">My bookings</h2></div><Link to="/#movies" className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold hover:bg-red-500">Book a movie</Link></div>
      {loading && <p className="mt-8 text-sm text-zinc-400">Loading your bookings...</p>}
      {error && <p role="alert" className="mt-8 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">{error}</p>}
      {!loading && !error && bookings.length === 0 && <div className="mt-6 rounded-2xl border border-white/10 bg-[#121218] px-6 py-14 text-center"><h3 className="text-xl font-bold">No bookings yet</h3><p className="mt-2 text-sm text-zinc-400">Your movie reservations will appear here after you book.</p><Link to="/#movies" className="mt-5 inline-flex rounded-xl bg-red-600 px-5 py-3 text-sm font-bold hover:bg-red-500">Explore movies</Link></div>}
      <div className="mt-6 space-y-4">{bookings.map(booking => <article key={booking.booking_id} className="rounded-2xl border border-white/10 bg-[#121218] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><p className="text-xs text-zinc-500">Booking #{booking.booking_id}</p><h3 className="mt-1 text-xl font-bold">{booking.movie_title}</h3><p className="mt-1 text-sm text-zinc-400">{new Date(booking.screening_time).toLocaleString()}</p></div><span className={`w-fit rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusStyle[booking.payment_status] || statusStyle.failed}`}>{booking.payment_status.replaceAll("_", " ")}</span></div>
        <div className="mt-5 grid gap-3 border-t border-white/10 pt-5 text-sm sm:grid-cols-2"><p className="text-zinc-400">Cinema <span className="block mt-1 font-semibold text-white">{booking.cinema_name} · {booking.cinema_location}</span></p><p className="text-zinc-400">Room <span className="block mt-1 font-semibold text-white">{booking.room_name}</span></p><p className="text-zinc-400">Seats <span className="block mt-1 font-semibold text-white">{booking.seats?.length ? booking.seats.map(s => `${s.row_label}${s.seat_number}`).join(", ") : "No seats currently attached"}</span></p><p className="text-zinc-400">Total <span className="block mt-1 font-semibold text-white">{money(booking.total_amount_cents, booking.currency)}</span></p></div>
        <Link to={`/booking-confirmation/${booking.booking_id}`} className="mt-5 inline-flex text-sm font-bold text-red-400 hover:text-red-300">View booking details <span className="ml-2">→</span></Link>
      </article>)}</div>
    </main>
  </div>;
}
