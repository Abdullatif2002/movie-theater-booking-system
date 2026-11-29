import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:3000/api";
const field = "w-full rounded-xl border border-white/10 bg-[#09090d] px-3 py-3 text-sm text-white outline-none focus:border-red-500";
const btn = "rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold hover:bg-red-500 disabled:opacity-50";
const lightBtn = "rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-red-500";

type Tab = "Overview" | "Cinemas" | "Rooms" | "Seats" | "Showtimes" | "Staff";
type AnyRow = Record<string, any>;

export default function AdminDashboard() {
  const navigate = useNavigate();
  const token = sessionStorage.getItem("cinemax_token");
  const [tab, setTab] = useState<Tab>("Overview");
  const [user, setUser] = useState<AnyRow>({});
  const [data, setData] = useState({ cinemas: [] as AnyRow[], rooms: [] as AnyRow[], seats: [] as AnyRow[], movies: [] as AnyRow[], showtimes: [] as AnyRow[], users: [] as AnyRow[] });
  const [roomId, setRoomId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<AnyRow>({});

  const logout = () => {
    sessionStorage.removeItem("cinemax_token");
    sessionStorage.removeItem("cinemax_user");
    navigate("/staff/login", { replace: true });
  };

  async function api(path: string, options: RequestInit = {}) {
    if (!token) throw new Error("Please sign in again.");
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(options.headers || {}) },
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 401) { logout(); throw new Error("Session expired. Please sign in again."); }
    if (!response.ok) throw new Error(result.message || result.error || `Request failed (${response.status})`);
    return result;
  }

  async function load() {
    setError("");
    const [c, r, m, s, u] = await Promise.all([
      api("/cinemas"), api("/rooms"),
      fetch(`${API}/movies`).then(async x => { if (!x.ok) throw new Error("Could not load movies"); return x.json(); }),
      api("/management/showtimes"), api("/admin/users"),
    ]);
    setData({ cinemas: c.cinemas || [], rooms: r.rooms || [], seats: data.seats, movies: Array.isArray(m) ? m : m.movies || [], showtimes: s.showtimes || [], users: u.users || [] });
  }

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

  async function showtimeAction(id: number, action: "cancel" | "complete") {
    if (!window.confirm(action === "cancel" ? "Cancel this showtime?" : "Mark this showtime completed?")) return;
    setBusy(true); setError(""); setMessage("");
    try { await api(`/management/showtimes/${id}/${action}`, { method: "PATCH" }); setMessage("Showtime updated."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update showtime."); }
    finally { setBusy(false); }
  }

  const tabs: Tab[] = ["Overview", "Cinemas", "Rooms", "Seats", "Showtimes", "Staff"];
  const rows = tab === "Cinemas" ? data.cinemas : tab === "Rooms" ? data.rooms : tab === "Seats" ? data.seats : tab === "Showtimes" ? data.showtimes : data.users;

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

  const title = (row: AnyRow) => tab === "Cinemas" ? row.name : tab === "Rooms" ? row.room_name : tab === "Seats" ? `${row.row_label}${row.seat_number}` : tab === "Showtimes" ? row.movie_title : row.full_name;

  return <div className="min-h-screen bg-[#09090d] text-white">
    <header className="border-b border-white/10 bg-[#111116] px-5 py-5"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
      <div><button onClick={() => navigate("/")} className="text-xl font-black">CINE<span className="text-red-500">MAX</span></button><p className="mt-1 text-xs text-zinc-500">Admin Management Portal</p></div>
      <div className="flex items-center gap-3"><span className="hidden text-sm text-zinc-400 sm:inline">{user.full_name || user.email} · Admin</span><button className={lightBtn} onClick={() => navigate("/staff/corporate-screening")}>Corporate requests</button><button className={lightBtn} onClick={logout}>Logout</button></div>
    </div></header>
    <div className="mx-auto grid max-w-7xl gap-6 px-5 py-7 lg:grid-cols-[210px_1fr]">
      <aside className="h-fit rounded-2xl border border-white/10 bg-[#111116] p-3"><p className="px-3 py-2 text-xs font-bold uppercase tracking-widest text-zinc-500">Management</p><nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">{tabs.map(t => <button key={t} onClick={() => { setTab(t); setEditing(null); setForm({}); setError(""); setMessage(""); }} className={`rounded-xl px-3 py-3 text-left text-sm font-semibold ${tab === t ? "bg-red-600 text-white" : "text-zinc-400 hover:bg-white/5 hover:text-white"}`}>{t}</button>)}</nav></aside>
      <main className="min-w-0"><div className="mb-6 flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-red-500">CINEMAX Admin</p><h1 className="mt-2 text-3xl font-black">{tab}</h1></div><button className={lightBtn} onClick={() => load().catch(e => setError(e.message))} disabled={busy}>Refresh</button></div>
        {error && <p role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{error}</p>}
        {message && <p role="status" className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">{message}</p>}
        {tab === "Overview" && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Cinemas",data.cinemas.length],["Rooms",data.rooms.length],["Showtimes",data.showtimes.length],["Users",data.users.length]].map(([k,v]) => <div key={k} className="rounded-2xl border border-white/10 bg-[#111116] p-6"><p className="text-sm text-zinc-400">{k}</p><p className="mt-3 text-4xl font-black">{v}</p></div>)}</div>}
        {tab === "Seats" && <div className="mb-4 rounded-2xl border border-white/10 bg-[#111116] p-4"><label className="mb-2 block text-sm text-zinc-400">Choose room</label><select className={field} value={roomId} onChange={e => loadSeats(e.target.value)}><option value="">Select a room</option>{data.rooms.map(r => <option key={r.room_id} value={r.room_id}>{r.room_name} (Room #{r.room_id})</option>)}</select></div>}
        {["Cinemas","Rooms","Seats","Showtimes","Staff"].includes(tab) && <form id="admin-edit-form" onSubmit={submit} className="mb-5 grid gap-3 rounded-2xl border border-white/10 bg-[#111116] p-5 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">{editing ? "Edit" : "Add"} {tab === "Staff" ? "staff account" : tab.slice(0,-1)}</h2>
          {tab === "Cinemas" && <><input className={field} placeholder="Cinema name" value={form.name || ""} onChange={e => setForm({...form,name:e.target.value})} required/><input className={field} placeholder="Location" value={form.location || ""} onChange={e => setForm({...form,location:e.target.value})} required/></>}
          {tab === "Rooms" && <><select className={field} value={form.cinema_id || ""} onChange={e => setForm({...form,cinema_id:e.target.value})} required disabled={!!editing}><option value="">Select cinema</option>{data.cinemas.map(c=><option key={c.cinema_id} value={c.cinema_id}>{c.name}</option>)}</select><input className={field} placeholder="Room name" value={form.room_name || ""} onChange={e=>setForm({...form,room_name:e.target.value})} required/><input className={field} type="number" min="1" placeholder="Capacity" value={form.capacity || ""} onChange={e=>setForm({...form,capacity:e.target.value})} required/></>}
          {tab === "Seats" && <><input className={field} placeholder="Row label (not 13)" maxLength={10} value={form.row_label || ""} onChange={e=>setForm({...form,row_label:e.target.value})} required/><input className={field} type="number" min="1" placeholder="Seat number" value={form.seat_number || ""} onChange={e=>setForm({...form,seat_number:e.target.value})} required/><label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={!!form.is_accessible} onChange={e=>setForm({...form,is_accessible:e.target.checked})}/> Accessible seat</label></>}
          {tab === "Showtimes" && <><select className={field} value={form.movie_id || ""} onChange={e=>setForm({...form,movie_id:e.target.value})} required><option value="">Select movie</option>{data.movies.map(m=><option key={m.movie_id} value={m.movie_id}>{m.title}</option>)}</select><select className={field} value={form.room_id || ""} onChange={e=>setForm({...form,room_id:e.target.value})} required><option value="">Select room</option>{data.rooms.map(r=><option key={r.room_id} value={r.room_id}>{r.room_name}</option>)}</select><input className={field} type="datetime-local" value={form.screening_time || ""} onChange={e=>setForm({...form,screening_time:e.target.value})} required/></>}
          {tab === "Staff" && <><input className={field} placeholder="Full name" value={form.full_name || ""} onChange={e=>setForm({...form,full_name:e.target.value})} required/><input className={field} type="email" placeholder="Email" value={form.email || ""} onChange={e=>setForm({...form,email:e.target.value})} required/><input className={field} type="password" minLength={8} placeholder="Password (min 8 characters)" value={form.password || ""} onChange={e=>setForm({...form,password:e.target.value})} required/></>}
          <div className="flex gap-2 sm:col-span-2"><button className={btn} disabled={busy || (tab === "Seats" && !roomId)}>{busy ? "Saving..." : editing ? "Save changes" : "Create"}</button>{editing && <button type="button" className={lightBtn} onClick={()=>{setEditing(null);setForm({});}}>Cancel</button>}</div>
        </form>}
        {tab !== "Overview" && tab !== "Seats" && tab !== "Cinemas" && tab !== "Rooms" && tab !== "Showtimes" && tab !== "Staff" ? null : null}
        {tab === "Seats" || tab === "Cinemas" || tab === "Rooms" || tab === "Showtimes" || tab === "Staff" ? <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#111116]"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-white/5 text-xs uppercase text-zinc-500"><tr><th className="p-4">Record</th><th className="p-4">Details</th><th className="p-4">Actions</th></tr></thead><tbody>{rows.map((row: AnyRow) => <tr key={row.cinema_id || row.room_id || row.seat_id || row.showtime_id || row.user_id} className="border-t border-white/5"><td className="p-4">{row.cinema_id || row.room_id || row.seat_id || row.showtime_id || row.user_id}</td><td className="p-4"><p className="font-semibold">{title(row)}</p><p className="mt-1 text-xs text-zinc-500">{tab === "Cinemas" ? row.location : tab === "Rooms" ? `Cinema ID ${row.cinema_id} · Capacity ${row.capacity}` : tab === "Seats" ? `Room ${row.room_id} · Accessible: ${row.is_accessible ? "Yes" : "No"}` : tab === "Showtimes" ? `${row.cinema_name} / ${row.room_name} · ${new Date(row.screening_time).toLocaleString()} · ${row.status}` : `${row.email} · ${row.role}`}</p></td><td className="p-4"><div className="flex flex-wrap gap-2">
          {tab === "Staff" ? <select className="rounded-lg border border-white/10 bg-[#09090d] px-2 py-2" value={row.role} disabled={row.user_id === user.user_id || busy} onChange={e=>updateRole(row.user_id,e.target.value)}><option value="customer">Customer</option><option value="staff">Staff</option><option value="admin">Admin</option></select> : tab === "Showtimes" ? row.status === "scheduled" && <><button type="button" className={lightBtn} onClick={() => startEdit(row)}>Edit</button><button className={lightBtn} onClick={()=>showtimeAction(row.showtime_id,"cancel")}>Cancel</button><button className={lightBtn} onClick={()=>showtimeAction(row.showtime_id,"complete")}>Complete</button></> : <><button type="button" className={lightBtn} onClick={() => startEdit(row)}>Edit</button><button className={lightBtn} onClick={()=>remove(tab==="Cinemas"?`/cinemas/${row.cinema_id}`:tab==="Rooms"?`/rooms/${row.room_id}`:`/seats/${row.seat_id}`)}>Delete</button></>}
        </div></td></tr>)}</tbody></table>{rows.length===0 && <p className="p-6 text-sm text-zinc-500">{tab==="Seats" && !roomId ? "Select a room to view its seats." : "No records found."}</p>}</div> : null}
        <p className="mt-5 text-xs text-zinc-600">Admin actions are protected by the backend role checks. Avoid changing or deleting seats and rooms that are linked to existing bookings.</p>
      </main>
    </div>
  </div>;
}
