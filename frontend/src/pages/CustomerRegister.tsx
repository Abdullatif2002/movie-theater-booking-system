import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE } from "../config/api";

export default function CustomerRegister() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create account.");
      sessionStorage.setItem("cinemax_token", data.token);
      sessionStorage.setItem("cinemax_user", JSON.stringify(data.user));
      navigate("/account", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#09090d] px-5 py-12 text-white">
      <section className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#121218] p-7 shadow-2xl sm:p-10">
        <Link to="/" className="text-xl font-black">CINE<span className="text-red-500">MAX</span></Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-[.25em] text-red-400">Join the experience</p>
        <h1 className="mt-2 text-3xl font-black">Create your <span className="text-red-500">account</span></h1>
        <p className="mt-2 text-sm text-zinc-400">Create an account to book tickets and keep track of your reservations.</p>
        {error && <div role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}
        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <label className="block text-sm text-zinc-300">Full name
            <input value={fullName} onChange={e => setFullName(e.target.value)} autoComplete="name" required maxLength={100} className="mt-2 w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-white outline-none focus:border-red-500" placeholder="Your full name" />
          </label>
          <label className="block text-sm text-zinc-300">Email address
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required className="mt-2 w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-white outline-none focus:border-red-500" placeholder="you@example.com" />
          </label>
          <label className="block text-sm text-zinc-300">Password
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required className="mt-2 w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-white outline-none focus:border-red-500" placeholder="At least 8 characters" />
          </label>
          <label className="block text-sm text-zinc-300">Confirm password
            <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} autoComplete="new-password" minLength={8} required className="mt-2 w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-white outline-none focus:border-red-500" placeholder="Enter your password again" />
          </label>
          <button disabled={loading} className="w-full rounded-xl bg-red-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-red-500 disabled:opacity-60">{loading ? "Creating account..." : "Create account"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-zinc-400">Already have an account? <Link to="/customer/login" className="font-semibold text-red-400 hover:text-red-300">Sign in</Link></p>
        <Link to="/" className="mt-5 block text-center text-sm text-zinc-500 hover:text-white">Back to home</Link>
      </section>
    </main>
  );
}
