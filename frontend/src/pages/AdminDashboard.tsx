import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config/api";

const API = `${API_BASE}`;
const field = "w-full rounded-xl border border-white/10 bg-[#09090d] px-3 py-3 text-sm text-white outline-none focus:border-red-500";
const btn = "rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold hover:bg-red-500 disabled:opacity-50";
const lightBtn = "rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-red-500";

type Tab = "Overview" | "Cinemas" | "Rooms" | "Seats" | "Showtimes" | "Bookings" | "Staff";
type AnyRow = Record<string, any>;

function screeningTimestamp(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value !== "string") return Number.NaN;

  const text = value.trim();
  if (!text) return Number.NaN;

  // PostgreSQL/ISO timestamps: preserve local wall time when no timezone is supplied.
  const iso = text.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?(Z|[+-]\d{2}:?\d{2})?$/i
  );
  if (iso) {
    const [, year, month, day, hour = "0", minute = "0", second = "0", millis = "0", zone] = iso;
    if (zone) return Date.parse(text);
    return new Date(
      Number(year), Number(month) - 1, Number(day),
      Number(hour), Number(minute), Number(second), Number(millis.padEnd(3, "0"))
    ).getTime();
  }

  // Finnish/European display format: DD/MM/YYYY, HH:mm[:ss].
  const european = text.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
  );
  if (european) {
    const [, day, month, year, hour = "0", minute = "0", second = "0"] = european;
    return new Date(
      Number(year), Number(month) - 1, Number(day),
      Number(hour), Number(minute), Number(second)
    ).getTime();
  }

  const parsed = Date.parse(text);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const token = sessionStorage.getItem("cinemax_token");
  const [tab, setTab] = useState<Tab>("Overview");
  const [user, setUser] = useState<AnyRow>({});
  const [data, setData] = useState({ cinemas: [] as AnyRow[], rooms: [] as AnyRow[], seats: [] as AnyRow[], movies: [] as AnyRow[], showtimes: [] as AnyRow[], bookings: [] as AnyRow[], users: [] as AnyRow[] });
  const [roomId, setRoomId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<AnyRow>({});
  const [bookingDetails, setBookingDetails] = useState<AnyRow | null>(null);
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatus, setBookingStatus] = useState("");
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingTotalPages, setBookingTotalPages] = useState(1);
  const [bulkRows, setBulkRows] = useState("A,B,C,D,E,F,G,H,I,J");
  const [bulkSeatsPerRow, setBulkSeatsPerRow] = useState("10");
  const [showtimeView, setShowtimeView] = useState<"upcoming" | "past" | "all">("upcoming");

  const logout = () => {
    sessionStorage.removeItem("cinemax_token");
    sessionStorage.removeItem("cinemax_user");
    navigate("/staff/login", { replace: true });
  };

  async function api(path: string, options: RequestInit = {}) {
    if (!token) throw new Error("Please sign in again.");
    const response = await fetch(`${API}${path}`, {
      ...options,
      cache: !options.method || options.method.toUpperCase() === "GET" ? "no-store" : options.cache,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(options.headers || {}) },
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 401) { logout(); throw new Error("Session expired. Please sign in again."); }
    if (!response.ok) throw new Error(result.message || result.error || `Request failed (${response.status})`);
    return result;
  }

  async function load() {
    setError("");
    const [c, r, m, s, b, u] = await Promise.all([
      api("/cinemas"), api("/rooms"),
      fetch(`${API}/movies`, { cache: "no-store" }).then(async x => { if (!x.ok) throw new Error("Could not load movies"); return x.json(); }),
      api("/management/showtimes"), api(`/staff/reservations?page=${bookingPage}&limit=50`), api("/admin/users"),
    ]);
    setData({ cinemas: c.cinemas || [], rooms: r.rooms || [], seats: data.seats, movies: Array.isArray(m) ? m : m.movies || [], showtimes: s.showtimes || [], bookings: b.reservations || [], users: u.users || [] });
    setBookingTotalPages(b.pagination?.totalPages || 1);
  }

  useEffect(() => {
    if (tab === "Bookings") load().catch(e => setError(e.message));
    // Reload reservation page when the admin changes pages.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingPage]);

  useEffect(() => {
    const stored = sessionStorage.getItem("cinemax_user");
    try {
      const parsed = stored ? JSON.parse(stored) : null;
      if (!token || parsed?.role !== "admin") { navigate("/staff/login", { replace: true }); return; }
      setUser(parsed);
      api("/auth/me").then(x => {
        if (x.user?.role !== "admin") { logout(); return; }
        load().catch(e => setError(e.message));
      }).catch(e => setError(e.message));
    } catch { logout(); }
    // Initial authentication check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refreshCurrentTab() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await load();
      if (tab === "Seats" && roomId) await loadSeats(roomId);
      setMessage("Latest data loaded successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not refresh data.");
    } finally {
      setBusy(false);
    }
  }

  async function loadSeats(id: string) {
    setRoomId(id);
    if (!id) { setData(d => ({ ...d, seats: [] })); return; }
    try { const x = await api(`/seats/rooms/${id}`); setData(d => ({ ...d, seats: x.seats || [] })); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load seats"); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      let path = ""; let method = editing ? "PATCH" : "POST"; let body: AnyRow = { ...form };
      if (tab === "Cinemas") path = editing ? `/cinemas/${editing}` : "/cinemas";
      if (tab === "Rooms") {
        path = editing ? `/rooms/${editing}` : "/rooms";
        body = editing ? { room_name: form.room_name, capacity: Number(form.capacity) } : { cinema_id: Number(form.cinema_id), room_name: form.room_name, capacity: Number(form.capacity) };
      }
      if (tab === "Seats") {
        path = editing ? `/seats/${editing}` : `/seats/rooms/${roomId}`;
        body = { row_label: form.row_label, seat_number: Number(form.seat_number), is_accessible: !!form.is_accessible };
      }
      if (tab === "Showtimes") {
        path = editing ? `/management/showtimes/${editing}` : "/management/showtimes";
        body = { movie_id: Number(form.movie_id), room_id: Number(form.room_id), screening_time: form.screening_time };
      }
      if (tab === "Staff") { path = "/admin/users"; body = { full_name: form.full_name, email: form.email, password: form.password }; }
      await api(path, { method, body: JSON.stringify(body) });
      setMessage(editing ? "Changes saved." : "Created successfully.");
      setEditing(null); setForm({});
      await load();
      if (tab === "Seats" && roomId) await loadSeats(roomId);
    } catch (e) { setError(e instanceof Error ? e.message : "Operation failed."); }
    finally { setBusy(false); }
  }

  async function generateSeats() {
    if (!roomId) { setError("Choose a screening room first."); return; }
    const rows = bulkRows.split(",").map(x => x.trim().toUpperCase()).filter(Boolean);
    const seatsPerRow = Number(bulkSeatsPerRow);
    if (!rows.length || rows.some(x => !/^[A-Z]$/.test(x)) || new Set(rows).size !== rows.length || !Number.isInteger(seatsPerRow) || seatsPerRow < 1 || seatsPerRow > 30) {
      setError("Enter unique row labels separated by commas (A,B,C...) and 1–30 seats per row.");
      return;
    }
    const total = rows.length * seatsPerRow;
    if (!window.confirm(`Generate the seating layout for ${total} seats in ${data.rooms.find(r => String(r.room_id) === roomId)?.room_name || "this room"}? Existing seats will be kept; duplicate positions will be skipped.`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await api(`/seats/rooms/${roomId}/bulk`, { method: "POST", body: JSON.stringify({ rows, seats_per_row: seatsPerRow, is_accessible: false }) });
      setMessage(`${result.message} Total seats in room: ${result.total}.`);
      await loadSeats(roomId);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not generate seats."); }
    finally { setBusy(false); }
  }

  async function remove(path: string) {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    setBusy(true); setError(""); setMessage("");
    try { await api(path, { method: "DELETE" }); setMessage("Deleted successfully."); await load(); if (tab === "Seats" && roomId) await loadSeats(roomId); }
    catch (e) { setError(e instanceof Error ? e.message : "Delete failed."); }
    finally { setBusy(false); }
  }

  async function updateRole(id: number, role: string) {
    setBusy(true); setError(""); setMessage("");
    try { await api(`/admin/users/${id}/role`, { method: "PATCH", body: JSON.stringify({ role }) }); setMessage("User role updated."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Role update failed."); await load(); }
    finally { setBusy(false); }
  }

  async function updateUserStatus(id: number, is_active: boolean) {
    const action = is_active ? "reactivate" : "deactivate";
    if (!window.confirm(`Are you sure you want to ${action} this account? ${is_active ? "The user will be able to sign in again." : "The user will immediately lose access and will not be able to sign in."} Booking and payment history will be preserved.`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await api(`/admin/users/${id}/status`, { method: "PATCH", body: JSON.stringify({ is_active }) });
      setMessage(is_active ? "Account reactivated." : "Account deactivated. Login access has been blocked.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update account status."); }
    finally { setBusy(false); }
  }

  async function permanentlyDeleteUser(id: number, fullName: string) {
    if (!window.confirm(`Permanently delete the deactivated account for ${fullName}? This cannot be undone. Accounts with booking history cannot be deleted.`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await api(`/admin/users/${id}`, { method: "DELETE" });
      setMessage(result.message || "Account permanently deleted.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not permanently delete account."); }
    finally { setBusy(false); }
  }

  async function showtimeAction(id: number, action: "cancel" | "complete") {
    if (!window.confirm(action === "cancel" ? "Cancel this showtime?" : "Mark this showtime completed?")) return;
    setBusy(true); setError(""); setMessage("");
    try { await api(`/management/showtimes/${id}/${action}`, { method: "PATCH" }); setMessage("Showtime updated."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update showtime."); }
    finally { setBusy(false); }
  }

  async function deleteShowtime(id: number) {
    if (!window.confirm("Remove this past showtime from the admin schedule? Customer bookings and payment history will be preserved. Running and future showtimes cannot be removed.")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await api(`/management/showtimes/${id}`, { method: "DELETE" });
      setMessage("Past showtime archived. Customer booking and payment history was preserved.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete showtime.");
    } finally {
      setBusy(false);
    }
  }

  const tabs: Tab[] = ["Overview", "Cinemas", "Rooms", "Seats", "Showtimes", "Bookings", "Staff"];
  const rows = tab === "Cinemas" ? data.cinemas : tab === "Rooms" ? data.rooms : tab === "Seats" ? data.seats : tab === "Showtimes" ? data.showtimes : tab === "Bookings" ? data.bookings : data.users;
  const now = Date.now();
  const filteredShowtimes = data.showtimes.filter((row: AnyRow) => {
    if (showtimeView === "all") return true;

    const status = String(row.status ?? "").toLowerCase();
    const timestamp = screeningTimestamp(row.screening_time);
    const hasValidTime = Number.isFinite(timestamp);
    const isUpcoming = status === "scheduled" && hasValidTime && timestamp >= now;
    const isPastOrCompleted =
      status === "completed" ||
      status === "cancelled" ||
      (status === "scheduled" && hasValidTime && timestamp < now);

    return showtimeView === "upcoming" ? isUpcoming : isPastOrCompleted;
  });

  function startEdit(row: AnyRow) {
    const id = Number(
      tab === "Cinemas" ? row.cinema_id :
      tab === "Rooms" ? row.room_id :
      tab === "Seats" ? row.seat_id :
      tab === "Showtimes" ? row.showtime_id : row.user_id
    );

    if (!Number.isInteger(id) || id <= 0) {
      setError("Could not identify this record. Refresh the list and try again.");
      return;
    }

    setError("");
    setMessage("");
    setEditing(id);

    if (tab === "Cinemas") {
      setForm({ name: row.name ?? "", location: row.location ?? "" });
    } else if (tab === "Rooms") {
      setForm({
        cinema_id: String(row.cinema_id ?? ""),
        room_name: row.room_name ?? "",
        capacity: String(row.capacity ?? ""),
      });
    } else if (tab === "Seats") {
      setForm({
        row_label: row.row_label ?? "",
        seat_number: String(row.seat_number ?? ""),
        is_accessible: Boolean(row.is_accessible),
      });
    } else if (tab === "Showtimes") {
      const screeningDate = new Date(row.screening_time);
      const localDateTime = new Date(
        screeningDate.getTime() - screeningDate.getTimezoneOffset() * 60000
      ).toISOString().slice(0, 16);
      setForm({
        movie_id: String(row.movie_id ?? ""),
        room_id: String(row.room_id ?? ""),
        screening_time: localDateTime,
      });
    }

    requestAnimationFrame(() => {
      document.getElementById("admin-edit-form")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });
  }

  const title = (row: AnyRow) => tab === "Cinemas" ? row.name : tab === "Rooms" ? row.room_name : tab === "Seats" ? `${row.row_label}${row.seat_number}` : tab === "Showtimes" ? row.movie_title : tab === "Bookings" ? `Booking #${row.booking_id} · ${row.movie_title}` : row.full_name;

  return <div className="min-h-screen bg-[#09090d] text-white">
    <header className="border-b border-white/10 bg-[#111116] px-5 py-5"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
      <div><button onClick={() => navigate("/")} className="text-xl font-black">CINE<span className="text-red-500">MAX</span></button><p className="mt-1 text-xs text-zinc-500">Admin Management Portal</p></div>
      <div className="flex items-center gap-3"><span className="hidden text-sm text-zinc-400 sm:inline">{user.full_name || user.email} · Admin</span><button className={lightBtn} onClick={() => navigate("/staff/corporate-screening")}>Corporate requests</button><button className={lightBtn} onClick={logout}>Logout</button></div>
    </div></header>
    <div className="mx-auto grid max-w-7xl gap-6 px-5 py-7 lg:grid-cols-[210px_1fr]">
      <aside className="h-fit rounded-2xl border border-white/10 bg-[#111116] p-3"><p className="px-3 py-2 text-xs font-bold uppercase tracking-widest text-zinc-500">Management</p><nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">{tabs.map(t => <button key={t} onClick={() => { setTab(t); setEditing(null); setForm({}); setError(""); setMessage(""); }} className={`rounded-xl px-3 py-3 text-left text-sm font-semibold ${tab === t ? "bg-red-600 text-white" : "text-zinc-400 hover:bg-white/5 hover:text-white"}`}>{t}</button>)}</nav></aside>
      <main className="min-w-0"><div className="mb-6 flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-red-500">CINEMAX Admin</p><h1 className="mt-2 text-3xl font-black">{({Cinemas:"Cinema Halls",Rooms:"Screening Rooms",Seats:"Seat Management",Showtimes:"Movie Showtimes",Bookings:"Bookings & Reservations",Staff:"Staff & Users"} as Record<string,string>)[tab] || tab}</h1></div><button type="button" className={lightBtn} onClick={refreshCurrentTab} disabled={busy}>{busy ? "Refreshing…" : "Refresh"}</button></div>
        {error && <p role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{error}</p>}
        {message && <p role="status" className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">{message}</p>}
        {tab === "Overview" && <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Cinema halls",data.cinemas.length],["Screening rooms",data.rooms.length],["Showtimes",data.showtimes.length],["Total bookings",data.bookings.length]].map(([k,v]) => <div key={k} className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#191922] to-[#111116] p-6 shadow-lg"><p className="text-sm text-zinc-400">{k}</p><p className="mt-3 text-4xl font-black tracking-tight">{v}</p></div>)}</div><div className="mt-5 grid gap-4 sm:grid-cols-3">{[["Paid",data.bookings.filter(x=>x.payment_status==="paid").length,"text-emerald-400"],["Awaiting payment",data.bookings.filter(x=>x.payment_status==="pending_payment").length,"text-amber-300"],["Other status",data.bookings.filter(x=>!["paid","pending_payment"].includes(x.payment_status)).length,"text-zinc-300"]].map(([label,count,color])=><div key={label} className="rounded-2xl border border-white/10 bg-[#111116] p-5"><p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{label}</p><p className={`mt-2 text-3xl font-black ${color}`}>{count}</p></div>)}</div><section className="mt-6 rounded-2xl border border-white/10 bg-[#111116] p-5"><div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Recent bookings</h2><p className="mt-1 text-sm text-zinc-500">Latest customer reservations across CINEMAX</p></div><button className={lightBtn} onClick={()=>setTab("Bookings")}>View all</button></div><div className="mt-4 divide-y divide-white/5">{data.bookings.slice(0,5).map(b=><div key={b.booking_id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold">{b.movie_title}</p><p className="mt-1 text-xs text-zinc-500">{b.customer_name} · {new Date(b.screening_time).toLocaleString()}</p></div><span className="rounded-full border border-white/10 px-3 py-1 text-xs capitalize text-zinc-300">{String(b.payment_status).replaceAll("_"," ")}</span></div>)}{data.bookings.length===0&&<p className="py-5 text-sm text-zinc-500">No customer bookings recorded yet.</p>}</div></section></>}
        {tab === "Seats" && <div className="mb-4 rounded-2xl border border-white/10 bg-[#111116] p-4"><label className="mb-2 block text-sm text-zinc-400">Choose room</label><select className={field} value={roomId} onChange={e => loadSeats(e.target.value)}><option value="">Select a room</option>{data.rooms.map(r => <option key={r.room_id} value={r.room_id}>{r.room_name} (Room #{r.room_id})</option>)}</select></div>}
        {tab === "Seats" && <div className="mb-4 rounded-2xl border border-white/10 bg-[#111116] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">Generate seats in one click</h2><p className="mt-1 text-sm text-zinc-500">Create a complete seating layout. Existing seats are preserved and duplicate positions are skipped.</p></div><span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">Bulk creation</span></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm text-zinc-300">Row labels <input className={`${field} mt-2`} value={bulkRows} onChange={e=>setBulkRows(e.target.value)} placeholder="A,B,C,D,E,F,G,H,I,J" /></label><label className="text-sm text-zinc-300">Seats per row <input className={`${field} mt-2`} type="number" min="1" max="30" value={bulkSeatsPerRow} onChange={e=>setBulkSeatsPerRow(e.target.value)} /></label></div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-zinc-500">Total requested: <strong className="text-white">{(bulkRows.split(",").map(x=>x.trim()).filter(Boolean).length * (Number(bulkSeatsPerRow)||0))} seats</strong> · Example: A–J × 10 = 100 seats</p><button type="button" className={btn} onClick={generateSeats} disabled={busy || !roomId}>{busy ? "Generating..." : "Generate seats"}</button></div>
        </div>}
        {["Cinemas","Rooms","Seats","Showtimes","Staff"].includes(tab) && <form id="admin-edit-form" onSubmit={submit} className="mb-5 grid gap-3 rounded-2xl border border-white/10 bg-[#111116] p-5 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">{editing ? "Edit" : "Add"} {tab === "Staff" ? "staff account" : tab === "Cinemas" ? "cinema hall" : tab === "Rooms" ? "screening room" : tab.slice(0,-1)}</h2>
          {tab === "Cinemas" && <><input className={field} placeholder="Cinema hall name (e.g. CINEMAX Oulu)" value={form.name || ""} onChange={e => setForm({...form,name:e.target.value})} required/><input className={field} placeholder="Location" value={form.location || ""} onChange={e => setForm({...form,location:e.target.value})} required/></>}
          {tab === "Rooms" && <><select className={field} value={form.cinema_id || ""} onChange={e => setForm({...form,cinema_id:e.target.value})} required disabled={!!editing}><option value="">Select cinema hall</option>{data.cinemas.map(c=><option key={c.cinema_id} value={c.cinema_id}>{c.name}</option>)}</select><input className={field} placeholder="Room name" value={form.room_name || ""} onChange={e=>setForm({...form,room_name:e.target.value})} required/><input className={field} type="number" min="1" placeholder="Capacity" value={form.capacity || ""} onChange={e=>setForm({...form,capacity:e.target.value})} required/></>}
          {tab === "Seats" && <><input className={field} placeholder="Row label (not 13)" maxLength={10} value={form.row_label || ""} onChange={e=>setForm({...form,row_label:e.target.value})} required/><input className={field} type="number" min="1" placeholder="Seat number" value={form.seat_number || ""} onChange={e=>setForm({...form,seat_number:e.target.value})} required/><label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={!!form.is_accessible} onChange={e=>setForm({...form,is_accessible:e.target.checked})}/> Accessible seat</label></>}
          {tab === "Showtimes" && <><select className={field} value={form.movie_id || ""} onChange={e=>setForm({...form,movie_id:e.target.value})} required><option value="">Select movie</option>{data.movies.map(m=><option key={m.movie_id} value={m.movie_id}>{m.title}</option>)}</select><select className={field} value={form.room_id || ""} onChange={e=>setForm({...form,room_id:e.target.value})} required><option value="">Select room</option>{data.rooms.map(r=><option key={r.room_id} value={r.room_id}>{r.room_name}</option>)}</select><input className={field} type="datetime-local" value={form.screening_time || ""} onChange={e=>setForm({...form,screening_time:e.target.value})} required/></>}
          {tab === "Staff" && <><input className={field} placeholder="Full name" value={form.full_name || ""} onChange={e=>setForm({...form,full_name:e.target.value})} required/><input className={field} type="email" placeholder="Email" value={form.email || ""} onChange={e=>setForm({...form,email:e.target.value})} required/><input className={field} type="password" minLength={8} placeholder="Password (min 8 characters)" value={form.password || ""} onChange={e=>setForm({...form,password:e.target.value})} required/></>}
          <div className="flex gap-2 sm:col-span-2"><button className={btn} disabled={busy || (tab === "Seats" && !roomId)}>{busy ? "Saving..." : editing ? "Save changes" : "Create"}</button>{editing && <button type="button" className={lightBtn} onClick={()=>{setEditing(null);setForm({});}}>Cancel</button>}</div>
        </form>}
        {tab !== "Overview" && tab !== "Seats" && tab !== "Cinemas" && tab !== "Rooms" && tab !== "Showtimes" && tab !== "Staff" ? null : null}
        {tab === "Bookings" && <section className="mb-5 rounded-2xl border border-white/10 bg-[#111116] p-4"><div className="grid gap-3 sm:grid-cols-[1fr_220px]"><input className={field} placeholder="Search customer, email or booking ID" value={bookingSearch} onChange={e=>setBookingSearch(e.target.value)}/><select className={field} value={bookingStatus} onChange={e=>setBookingStatus(e.target.value)}><option value="">All payment statuses</option><option value="paid">Paid</option><option value="pending_payment">Pending payment</option><option value="expired">Expired</option><option value="failed">Failed</option><option value="cancelled">Cancelled</option></select></div></section>}
        {tab === "Bookings" && <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#111116]"><table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-white/5 text-xs uppercase text-zinc-500"><tr><th className="p-4">Booking</th><th className="p-4">Customer</th><th className="p-4">Movie & screening</th><th className="p-4">Payment</th><th className="p-4">Seats</th><th className="p-4">Details</th></tr></thead><tbody>{data.bookings.filter(b=>(!bookingStatus||b.payment_status===bookingStatus)&&(!bookingSearch||`${b.booking_id} ${b.customer_name} ${b.customer_email}`.toLowerCase().includes(bookingSearch.toLowerCase()))).map(b=><tr key={b.booking_id} className="border-t border-white/5"><td className="p-4 font-bold">#{b.booking_id}<p className="mt-1 text-xs font-normal text-zinc-500">{new Date(b.created_at).toLocaleDateString()}</p></td><td className="p-4"><p className="font-semibold">{b.customer_name}</p><p className="text-xs text-zinc-500">{b.customer_email}</p></td><td className="p-4"><p className="font-semibold">{b.movie_title}</p><p className="mt-1 text-xs text-zinc-500">{new Date(b.screening_time).toLocaleString()} · {b.cinema_name} · {b.room_name}</p></td><td className="p-4"><span className="rounded-full border border-white/10 px-2.5 py-1 text-xs capitalize">{String(b.payment_status).replaceAll("_"," ")}</span><p className="mt-2 text-xs text-zinc-400">{(Number(b.total_amount_cents||0)/100).toFixed(2)} {b.currency}</p></td><td className="p-4">{b.ticket_count ?? 0}</td><td className="p-4"><button className={lightBtn} onClick={async()=>{try{const d=await api(`/staff/reservations/${b.booking_id}`);setBookingDetails(d);}catch(e){setError(e instanceof Error?e.message:"Could not load booking.");}}}>View details</button></td></tr>)}</tbody></table>{data.bookings.length===0&&<p className="p-6 text-sm text-zinc-500">No bookings found.</p>}<div className="flex items-center justify-between border-t border-white/10 px-4 py-3"><button disabled={bookingPage<=1} onClick={()=>setBookingPage(p=>Math.max(1,p-1))} className={`${lightBtn} disabled:opacity-30`}>Previous</button><span className="text-xs text-zinc-500">Page {bookingPage} of {bookingTotalPages}</span><button disabled={bookingPage>=bookingTotalPages} onClick={()=>setBookingPage(p=>Math.min(bookingTotalPages,p+1))} className={`${lightBtn} disabled:opacity-30`}>Next</button></div></div>}
        {bookingDetails && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={()=>setBookingDetails(null)}><section className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#15151d] p-6 shadow-2xl" onClick={e=>e.stopPropagation()}><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-red-400">Reservation details</p><h2 className="mt-2 text-2xl font-black">Booking #{bookingDetails.reservation?.booking_id}</h2></div><button className={lightBtn} onClick={()=>setBookingDetails(null)}>Close</button></div>{bookingDetails.reservation&&<div className="mt-5 grid gap-4 sm:grid-cols-2 text-sm">{Object.entries({"Customer":bookingDetails.reservation.customer_name,"Email":bookingDetails.reservation.customer_email,"Movie":bookingDetails.reservation.movie_title,"Cinema hall":bookingDetails.reservation.cinema_name,"Location":bookingDetails.reservation.cinema_location,"Screening room":bookingDetails.reservation.room_name,"Screening time":new Date(bookingDetails.reservation.screening_time).toLocaleString(),"Payment status":bookingDetails.reservation.payment_status,"Total":`${(Number(bookingDetails.reservation.total_amount_cents||0)/100).toFixed(2)} ${bookingDetails.reservation.currency}`,"Booked at":new Date(bookingDetails.reservation.created_at).toLocaleString()}).map(([k,v])=><div key={k} className="rounded-xl bg-white/[0.04] p-3"><p className="text-xs text-zinc-500">{k}</p><p className="mt-1 font-semibold">{String(v??"—")}</p></div>)}</div>}<h3 className="mt-6 font-bold">Reserved seats</h3><div className="mt-3 flex flex-wrap gap-2">{(bookingDetails.seats||[]).map((seat:AnyRow)=><span key={seat.seat_id} className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm">{seat.row_label}{seat.seat_number} · {seat.ticket_type_code}</span>)}{(!bookingDetails.seats||bookingDetails.seats.length===0)&&<p className="text-sm text-zinc-500">No seat details available.</p>}</div></section></div>}
        {tab === "Showtimes" && <section className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#111116] p-4">
          <div><p className="font-semibold">Showtime schedule</p><p className="mt-1 text-xs text-zinc-500">Past and completed screenings are separated from upcoming shows.</p></div>
          <div className="flex flex-wrap gap-2">
            {(["upcoming", "past", "all"] as const).map(view => <button key={view} type="button" onClick={() => { setShowtimeView(view); setError(""); setMessage(""); }} aria-pressed={showtimeView === view} className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize ${showtimeView === view ? "bg-red-600 text-white" : "border border-white/10 text-zinc-300 hover:border-red-500"}`}>{view === "past" ? "Past & completed" : view}</button>)}
          </div>
        </section>}
        {tab === "Seats" || tab === "Cinemas" || tab === "Rooms" || tab === "Showtimes" || tab === "Staff" ? <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#111116]"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-white/5 text-xs uppercase text-zinc-500"><tr><th className="p-4">Record</th><th className="p-4">Details</th><th className="p-4">Actions</th></tr></thead><tbody>{(tab === "Showtimes" ? filteredShowtimes : rows).map((row: AnyRow) => <tr key={row.cinema_id || row.room_id || row.seat_id || row.showtime_id || row.user_id} className="border-t border-white/5"><td className="p-4">{row.cinema_id || row.room_id || row.seat_id || row.showtime_id || row.user_id}</td><td className="p-4"><p className="font-semibold">{title(row)}</p><p className="mt-1 text-xs text-zinc-500">{tab === "Cinemas" ? row.location : tab === "Rooms" ? `Cinema ID ${row.cinema_id} · Capacity ${row.capacity}` : tab === "Seats" ? `Room ${row.room_id} · Accessible: ${row.is_accessible ? "Yes" : "No"}` : tab === "Showtimes" ? `${row.cinema_name} / ${row.room_name} · ${new Date(row.screening_time).toLocaleString()} · ${row.status}` : `${row.email} · ${row.role}${row.is_active === false ? " · deactivated" : ""}`}</p></td><td className="p-4"><div className="flex flex-wrap gap-2">
          {tab === "Staff" ? <><select className="rounded-lg border border-white/10 bg-[#09090d] px-2 py-2" value={row.role} disabled={row.user_id === user.user_id || busy} onChange={e=>updateRole(row.user_id,e.target.value)}><option value="customer">Customer</option><option value="staff">Staff</option><option value="admin">Admin</option></select><span className={`self-center rounded-full px-2.5 py-1 text-[11px] font-bold ${row.is_active ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300"}`}>{row.is_active ? "Active" : "Deactivated"}</span>{row.user_id !== user.user_id && <><button type="button" className={`${lightBtn} ${row.is_active ? "border-red-500/30 text-red-300" : "border-emerald-500/30 text-emerald-300"}`} disabled={busy} onClick={()=>updateUserStatus(row.user_id,!row.is_active)}>{row.is_active ? "Deactivate" : "Reactivate"}</button>{row.is_active === false && row.role !== "admin" && <button type="button" className={`${lightBtn} border-red-500/40 text-red-300 hover:bg-red-500/10`} disabled={busy} onClick={()=>permanentlyDeleteUser(row.user_id,row.full_name)}>Delete permanently</button>}</>}</> : tab === "Showtimes" ? <>{row.status === "scheduled" && new Date(row.screening_time).getTime() >= Date.now() && <><button type="button" className={lightBtn} onClick={() => startEdit(row)}>Edit</button><button className={lightBtn} onClick={()=>showtimeAction(row.showtime_id,"cancel")}>Cancel</button><button className={lightBtn} onClick={()=>showtimeAction(row.showtime_id,"complete")}>Complete</button></>}{Number.isFinite(screeningTimestamp(row.screening_time)) && screeningTimestamp(row.screening_time) < Date.now() && <button className={`${lightBtn} border-red-500/30 text-red-300 hover:bg-red-500/10`} disabled={busy} onClick={()=>deleteShowtime(row.showtime_id)}>Remove</button>}</> : <><button type="button" className={lightBtn} onClick={() => startEdit(row)}>Edit</button><button className={lightBtn} onClick={()=>remove(tab==="Cinemas"?`/cinemas/${row.cinema_id}`:tab==="Rooms"?`/rooms/${row.room_id}`:`/seats/${row.seat_id}`)}>Delete</button></>}
        </div></td></tr>)}</tbody></table>{(tab === "Showtimes" ? filteredShowtimes : rows).length===0 && <p className="p-6 text-sm text-zinc-500">{tab==="Seats" && !roomId ? "Select a room to view its seats." : tab === "Showtimes" ? "No showtimes in this view." : "No records found."}</p>}</div> : null}
        <p className="mt-5 text-xs text-zinc-600">Admin actions are protected by the backend role checks. Avoid changing or deleting seats and rooms that are linked to existing bookings.</p>
      </main>
    </div>
  </div>;
}
