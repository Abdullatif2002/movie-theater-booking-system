import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE } from "../config/api";

const API = `${API_BASE}`;
type Reservation = {
  booking_id: number; customer_name: string; customer_email: string;
  movie_title: string; screening_time: string; cinema_name: string;
  room_name: string; payment_status: string; total_amount_cents: number;
  currency: string; created_at: string; ticket_count: number;
};
const statusClass: Record<string,string> = {
  paid: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  pending_payment: "border-amber-500/25 bg-amber-500/10 text-amber-200",
  expired: "border-zinc-500/25 bg-zinc-500/10 text-zinc-300",
  failed: "border-red-500/25 bg-red-500/10 text-red-300",
  cancelled: "border-zinc-500/25 bg-zinc-500/10 text-zinc-300",
};
export default function StaffDashboard() {
  const navigate = useNavigate();
  const [rows,setRows] = useState<Reservation[]>([]);
  const [query,setQuery] = useState("");
  const [status,setStatus] = useState("");
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [details,setDetails] = useState<any>(null);
  const [refreshKey,setRefreshKey] = useState(0);
  const [page,setPage] = useState(1);
  const [totalPages,setTotalPages] = useState(1);
  const user = (()=>{try{return JSON.parse(sessionStorage.getItem("cinemax_user")||"null");}catch{return null;}})();
  const token = sessionStorage.getItem("cinemax_token");
  const logout=useCallback(()=>{sessionStorage.removeItem("cinemax_token");sessionStorage.removeItem("cinemax_user");navigate("/staff/login",{replace:true});},[navigate]);
  useEffect(()=>{
    if(!token || !["staff","admin"].includes(user?.role)){navigate("/staff/login",{replace:true});return;}
    let active=true;
    fetch(`${API}/staff/reservations?page=${page}&limit=50`,{headers:{Authorization:`Bearer ${token}`},cache:"no-store"})
      .then(async r=>{const d=await r.json();if(r.status===401){logout();throw new Error("Session expired. Please sign in again.");}if(!r.ok)throw new Error(d.error||"Unable to load reservations.");if(active){setRows(d.reservations||[]);setTotalPages(d.pagination?.totalPages||1);}})
      .catch(e=>{if(active)setError(e.message||"Unable to load reservations.");})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[navigate,refreshKey,page,logout,token,user?.role]);
  const filtered=useMemo(()=>rows.filter(r=>(!status||r.payment_status===status)&&(!query||`${r.booking_id} ${r.customer_name} ${r.customer_email} ${r.movie_title}`.toLowerCase().includes(query.toLowerCase()))),[rows,status,query]);
  async function view(id:number){
    try{const r=await fetch(`${API}/staff/reservations/${id}`,{headers:{Authorization:`Bearer ${token}`},cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load booking.");setDetails(d);}
    catch(e){setError(e instanceof Error?e.message:"Could not load booking.");}
  }
  const paid=rows.filter(r=>r.payment_status==="paid").length;
  const pending=rows.filter(r=>r.payment_status==="pending_payment").length;
  return <div className="min-h-screen bg-[#08080d] text-white">
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#101016]/95 backdrop-blur-xl"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5"><div><Link to="/" className="text-xl font-black tracking-tight">CINE<span className="text-red-500">MAX</span></Link><p className="mt-1 text-xs text-zinc-500">Staff workspace · Reservations</p></div><div className="flex items-center gap-2"><span className="hidden text-sm text-zinc-400 sm:inline">{user?.full_name||user?.email} · {user?.role}</span><Link to="/staff/corporate-screening" className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold hover:border-red-500/50">Corporate requests</Link>{user?.role==="admin"&&<Link to="/admin" className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold hover:border-red-500/50">Admin portal</Link>}<button onClick={logout} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold hover:border-red-500/50">Logout</button></div></div></header>
    <main className="mx-auto max-w-7xl px-5 py-8 sm:py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.24em] text-red-400">CINEMAX operations</p><h1 className="mt-2 text-3xl font-black sm:text-4xl">Booking overview</h1><p className="mt-2 text-sm text-zinc-400">Customer reservations, selected seats and payment history in one place.</p></div><button onClick={()=>{setError("");setLoading(true);setRefreshKey(x=>x+1);}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold hover:border-red-500/50">↻ Refresh reservations</button></div>
      <div className="mt-7 grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#1b1720] to-[#111116] p-5"><p className="text-sm text-zinc-400">Reservations loaded</p><p className="mt-2 text-3xl font-black">{rows.length}</p></div><div className="rounded-2xl border border-white/10 bg-[#111116] p-5"><p className="text-sm text-zinc-400">Paid bookings</p><p className="mt-2 text-3xl font-black text-emerald-300">{paid}</p></div><div className="rounded-2xl border border-white/10 bg-[#111116] p-5"><p className="text-sm text-zinc-400">Awaiting payment</p><p className="mt-2 text-3xl font-black text-amber-200">{pending}</p></div></div>
      {error&&<p role="alert" className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">{error}</p>}
      <section className="mt-7 rounded-2xl border border-white/10 bg-[#111116] p-4"><div className="grid gap-3 md:grid-cols-[1fr_230px]"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search booking ID, customer, email or movie" className="rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-sm outline-none focus:border-red-500"/><select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-sm outline-none focus:border-red-500"><option value="">All payment statuses</option><option value="paid">Paid</option><option value="pending_payment">Pending payment</option><option value="expired">Expired</option><option value="failed">Failed</option><option value="cancelled">Cancelled</option></select></div></section>
      <section className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-[#111116]"><div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><div><h2 className="font-bold">Customer reservations</h2><p className="mt-1 text-xs text-zinc-500">Showing {filtered.length} records · Page {page} of {totalPages}</p></div></div>
      {loading?<p className="p-8 text-sm text-zinc-400">Loading reservations…</p>:filtered.length===0?<div className="p-12 text-center"><p className="font-semibold">No reservations found</p><p className="mt-2 text-sm text-zinc-500">Try another search or status filter.</p></div>:<div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-white/[0.03] text-[11px] uppercase tracking-wider text-zinc-500"><tr><th className="px-5 py-4">Booking</th><th className="px-5 py-4">Customer</th><th className="px-5 py-4">Movie & screening</th><th className="px-5 py-4">Seats</th><th className="px-5 py-4">Payment</th><th className="px-5 py-4">Action</th></tr></thead><tbody>{filtered.map(r=><tr key={r.booking_id} className="border-t border-white/[0.06] hover:bg-white/[0.02]"><td className="px-5 py-4 font-bold">#{r.booking_id}<p className="mt-1 text-xs font-normal text-zinc-500">{new Date(r.created_at).toLocaleDateString()}</p></td><td className="px-5 py-4"><p className="font-semibold">{r.customer_name}</p><p className="mt-1 text-xs text-zinc-500">{r.customer_email}</p></td><td className="px-5 py-4"><p className="font-semibold">{r.movie_title}</p><p className="mt-1 text-xs text-zinc-500">{new Date(r.screening_time).toLocaleString()}</p><p className="mt-1 text-xs text-zinc-500">{r.cinema_name} · {r.room_name}</p></td><td className="px-5 py-4">{r.ticket_count}</td><td className="px-5 py-4"><span className={`rounded-full border px-2.5 py-1 text-xs capitalize ${statusClass[r.payment_status]||statusClass.failed}`}>{r.payment_status.replaceAll("_"," ")}</span><p className="mt-2 text-xs text-zinc-400">{(Number(r.total_amount_cents||0)/100).toFixed(2)} {r.currency}</p></td><td className="px-5 py-4"><button onClick={()=>view(r.booking_id)} className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold hover:border-red-500/50">View seats & details</button></td></tr>)}</tbody></table></div>}
      {!loading&&<div className="flex items-center justify-between border-t border-white/10 px-5 py-4"><button disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))} className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold disabled:opacity-30">Previous</button><span className="text-xs text-zinc-500">Page {page} / {totalPages}</span><button disabled={page>=totalPages} onClick={()=>setPage(p=>Math.min(totalPages,p+1))} className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold disabled:opacity-30">Next</button></div>}</section>
    </main>
    {details&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={()=>setDetails(null)}><section onClick={e=>e.stopPropagation()} className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#15151d] p-6 shadow-2xl"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-red-400">Reservation details</p><h2 className="mt-2 text-2xl font-black">Booking #{details.reservation?.booking_id}</h2></div><button onClick={()=>setDetails(null)} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Close</button></div>{details.reservation&&<div className="mt-5 grid gap-3 sm:grid-cols-2">{Object.entries({"Customer":details.reservation.customer_name,"Email":details.reservation.customer_email,"Movie":details.reservation.movie_title,"Cinema hall":details.reservation.cinema_name,"Location":details.reservation.cinema_location,"Screening room":details.reservation.room_name,"Showtime":new Date(details.reservation.screening_time).toLocaleString(),"Payment":details.reservation.payment_status,"Created":new Date(details.reservation.created_at).toLocaleString(),"Paid at":details.reservation.paid_at?new Date(details.reservation.paid_at).toLocaleString():"—"}).map(([k,v])=><div key={k} className="rounded-xl bg-white/[0.04] p-3"><p className="text-xs text-zinc-500">{k}</p><p className="mt-1 text-sm font-semibold">{String(v??"—")}</p></div>)}</div>}<h3 className="mt-6 font-bold">Selected seats</h3><div className="mt-3 flex flex-wrap gap-2">{(details.seats||[]).map((s:any)=><span key={s.seat_id} className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm">{s.row_label}{s.seat_number} · {s.ticket_type_code}</span>)}{(!details.seats||details.seats.length===0)&&<p className="text-sm text-zinc-500">No seats are attached to this reservation.</p>}</div></section></div>}
  </div>;
}
