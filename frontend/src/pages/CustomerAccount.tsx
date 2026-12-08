import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { API_BASE } from "../config/api";

type Profile = {
  user_id?: number;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  avatar_url: string | null;
  role?: string;
};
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
const API = `${API_BASE}`;
const emptyProfile: Profile = { full_name: "", email: "", phone: "", address: "", avatar_url: null };

export default function CustomerAccount() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [profilePanel, setProfilePanel] = useState<"details" | "edit" | null>(null);
  const token = sessionStorage.getItem("cinemax_token");
  const user = (() => {
    try { return JSON.parse(sessionStorage.getItem("cinemax_user") || "null") as { full_name?: string; email?: string } | null; }
    catch { return null; }
  })();

  useEffect(() => {
    if (!token || !user) { navigate("/customer/login", { replace: true, state: { from: "/account" } }); return; }
    let active = true;
    Promise.all([
      fetch(`${API}/auth/profile`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }),
      fetch(`${API}/bookings/my`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }),
    ]).then(async ([profileResponse, bookingResponse]) => {
      const [profileData, bookingData] = await Promise.all([profileResponse.json(), bookingResponse.json()]);
      if (!profileResponse.ok) throw new Error(profileData.error || "Unable to load your profile.");
      if (!bookingResponse.ok) throw new Error(bookingData.error || "Unable to load bookings.");
      if (active) {
        setProfile({ ...emptyProfile, ...profileData.user });
        setPhotoPreview(profileData.user?.avatar_url || null);
        setBookings(bookingData.bookings || []);
      }
    }).catch(err => { if (active) setError(err instanceof Error ? err.message : "Unable to load account."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [navigate]);

  const money = (cents: number | string | null, currency: string) => `${((Number(cents) || 0) / 100).toFixed(2)} ${String(currency || "EUR").toUpperCase()}`;
  const signOut = () => { sessionStorage.removeItem("cinemax_token"); sessionStorage.removeItem("cinemax_user"); navigate("/", { replace: true }); };

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }
    // Allow larger original phone photos; the browser creates a high-quality,
    // reasonably sized profile copy before sending it to the API.
    if (file.size > 8 * 1024 * 1024) {
      setError("Choose a photo smaller than 8 MB.");
      event.target.value = "";
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const maxDimension = 1800;
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image editor is unavailable.");

      // High-quality downscaling without enlarging small source images.
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();

      // Keep JPEG quality high; only reduce it slightly if the API payload
      // would otherwise exceed the existing profile-image storage limit.
      let result = canvas.toDataURL("image/jpeg", 0.94);
      if (result.length > 4_200_000) result = canvas.toDataURL("image/jpeg", 0.90);
      if (result.length > 4_400_000) result = canvas.toDataURL("image/jpeg", 0.84);
      if (result.length > 4_500_000) {
        throw new Error("This photo is too detailed to upload. Please choose a smaller image.");
      }

      setPhotoPreview(result);
      setProfile(current => ({ ...current, avatar_url: result }));
      setError("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not process the selected photo.";
      setError(message);
    }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch(`${API}/auth/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(profile),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save profile.");
      setProfile({ ...emptyProfile, ...result.user });
      setPhotoPreview(result.user?.avatar_url || null);
      const stored = JSON.parse(sessionStorage.getItem("cinemax_user") || "{}");
      sessionStorage.setItem("cinemax_user", JSON.stringify({ ...stored, full_name: result.user.full_name, email: result.user.email, avatar_url: result.user.avatar_url || null }));
      window.dispatchEvent(new Event("cinemax:user-updated"));
      setProfilePanel("details");
      setMessage("Your profile has been updated.");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save profile."); }
    finally { setSaving(false); }
  }

  return <div className="min-h-screen bg-[#09090d] text-white"><Navbar />
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#19131a] to-[#111116] p-6 sm:p-9">
        <p className="text-xs font-bold uppercase tracking-[.25em] text-red-400">Customer account</p>
        <div className="mt-4 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-5">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-red-500/50 bg-white/5">
              {photoPreview ? <img src={photoPreview} alt="Your profile" className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-2xl font-black text-red-400">{(profile.full_name || user?.full_name || "C").slice(0,1).toUpperCase()}</div>}
            </div>
            <div className="flex min-w-0 flex-col justify-center">
              <h1 className="m-0 text-3xl font-black leading-[1.08] tracking-tight sm:text-4xl">Welcome, {profile.full_name || user?.full_name || "movie lover"}</h1>
              <p className="mt-1.5 text-sm leading-5 text-zinc-500">Manage your CINEMAX account and reservations</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => { setProfilePanel("edit"); setError(""); setMessage(""); }} className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-500">Edit profile</button>
            <button type="button" onClick={() => { setProfilePanel(profilePanel === "details" ? null : "details"); setError(""); setMessage(""); }} className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:border-red-500/50 hover:bg-white/5">{profilePanel === "details" ? "Hide details" : "Details"}</button>
            <button onClick={signOut} className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-zinc-200 hover:bg-white/5">Sign out</button>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {message && <p role="status" className="mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">{message}</p>}

      {profilePanel === "details" && <section className="mt-6 rounded-3xl border border-white/10 bg-[#121218] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-red-400">Personal information</p><h2 className="mt-2 text-2xl font-black">Your details</h2></div><button type="button" onClick={() => setProfilePanel("edit")} className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold hover:border-red-500/50">Edit details</button></div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:col-span-2"><div className="h-16 w-16 overflow-hidden rounded-full border border-red-500/30 bg-white/5">{photoPreview ? <img src={photoPreview} alt="Profile" className="h-full w-full object-cover"/> : <div className="flex h-full items-center justify-center text-xl font-black text-red-400">{(profile.full_name || "C").slice(0,1).toUpperCase()}</div>}</div><div><p className="text-xs text-zinc-500">Full name</p><p className="mt-1 font-semibold">{profile.full_name || "Not provided"}</p></div></div>
          {[ ["Email address", profile.email], ["Phone number", profile.phone], ["Address", profile.address] ].map(([label,value]) => <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"><p className="text-xs text-zinc-500">{label}</p><p className="mt-2 break-words text-sm font-semibold text-white">{value && value !== "null" ? value : "Not provided"}</p></div>)}
        </div>
      </section>}

      {profilePanel === "edit" && <section className="mt-6 rounded-3xl border border-white/10 bg-[#121218] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-red-400">Personal information</p><h2 className="mt-2 text-2xl font-black">Edit your profile</h2></div><button type="button" onClick={() => setProfilePanel("details")} className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold hover:border-red-500/50">Cancel</button></div>
        <form onSubmit={saveProfile} className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 flex flex-wrap items-center gap-4"><div className="h-16 w-16 overflow-hidden rounded-full border border-white/15 bg-white/5">{photoPreview ? <img src={photoPreview} alt="Profile preview" className="h-full w-full object-cover"/> : <div className="flex h-full items-center justify-center text-xl text-zinc-500">+</div>}</div><label className="cursor-pointer rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold hover:border-red-500">Upload profile photo<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={choosePhoto}/></label><span className="text-xs text-zinc-500">JPG, PNG or WebP · Max 3 MB</span></div>
          <label className="text-sm text-zinc-300">Full name<input className="mt-2 w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-white outline-none focus:border-red-500" value={profile.full_name} onChange={e=>setProfile({...profile,full_name:e.target.value})} required/></label>
          <label className="text-sm text-zinc-300">Email address<input type="email" className="mt-2 w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-white outline-none focus:border-red-500" value={profile.email} onChange={e=>setProfile({...profile,email:e.target.value})} required/></label>
          <label className="text-sm text-zinc-300">Phone number<input className="mt-2 w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-white outline-none focus:border-red-500" placeholder="+358..." value={profile.phone || ""} onChange={e=>setProfile({...profile,phone:e.target.value})}/></label>
          <label className="text-sm text-zinc-300">Address<input className="mt-2 w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-white outline-none focus:border-red-500" placeholder="Street, city, postal code" value={profile.address || ""} onChange={e=>setProfile({...profile,address:e.target.value})}/></label>
          <div className="sm:col-span-2 flex flex-wrap gap-2"><button disabled={saving || loading} className="rounded-xl bg-red-600 px-6 py-3 text-sm font-bold hover:bg-red-500 disabled:opacity-50">{saving ? "Saving..." : "Save changes"}</button><button type="button" onClick={() => setProfilePanel("details")} className="rounded-xl border border-white/15 px-6 py-3 text-sm font-semibold hover:bg-white/5">Cancel</button></div>
        </form>
      </section>}

      <div className="mt-10 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-red-400">Your activity</p><h2 className="mt-2 text-2xl font-black">My bookings</h2></div><Link to="/#movies" className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold hover:bg-red-500">Book a movie</Link></div>
      {loading && <p className="mt-8 text-sm text-zinc-400">Loading your account...</p>}
      {!loading && !error && bookings.length === 0 && <div className="mt-6 rounded-2xl border border-white/10 bg-[#121218] px-6 py-14 text-center"><h3 className="text-xl font-bold">No bookings yet</h3><p className="mt-2 text-sm text-zinc-400">Your movie reservations will appear here after you book.</p><Link to="/#movies" className="mt-5 inline-flex rounded-xl bg-red-600 px-5 py-3 text-sm font-bold hover:bg-red-500">Explore movies</Link></div>}
      <div className="mt-6 space-y-4">{bookings.map(booking => <article key={booking.booking_id} className="rounded-2xl border border-white/10 bg-[#121218] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><p className="text-xs text-zinc-500">Booking #{booking.booking_id}</p><h3 className="mt-1 text-xl font-bold">{booking.movie_title}</h3><p className="mt-1 text-sm text-zinc-400">{new Date(booking.screening_time).toLocaleString()}</p></div><span className={`w-fit rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusStyle[booking.payment_status] || statusStyle.failed}`}>{booking.payment_status.replaceAll("_", " ")}</span></div>
        <div className="mt-5 grid gap-3 border-t border-white/10 pt-5 text-sm sm:grid-cols-2"><p className="text-zinc-400">Cinema <span className="block mt-1 font-semibold text-white">{booking.cinema_name} · {booking.cinema_location}</span></p><p className="text-zinc-400">Room <span className="block mt-1 font-semibold text-white">{booking.room_name}</span></p><p className="text-zinc-400">Seats <span className="block mt-1 font-semibold text-white">{booking.seats?.length ? booking.seats.map(s => `${s.row_label}${s.seat_number}`).join(", ") : "No seats currently attached"}</span></p><p className="text-zinc-400">Total <span className="block mt-1 font-semibold text-white">{money(booking.total_amount_cents, booking.currency)}</span></p></div>
        <Link to={`/booking-confirmation/${booking.booking_id}`} className="mt-5 inline-flex text-sm font-bold text-red-400 hover:text-red-300">View booking details <span className="ml-2">→</span></Link>
      </article>)}</div>
    </main>
  </div>;
}
