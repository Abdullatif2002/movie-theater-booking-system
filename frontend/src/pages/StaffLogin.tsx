
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE } from "../config/api";

const API_URL = `${API_BASE}/auth/login`;

function StaffLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed.");
      }

      if (!["staff", "admin"].includes(data.user?.role)) {
        throw new Error("Access denied. Staff or Admin account required.");
      }

      if (typeof data.token !== "string" || !data.token) {
        throw new Error("Login token was not returned by the server.");
      }

      sessionStorage.setItem("cinemax_token", data.token);
      sessionStorage.setItem(
        "cinemax_user",
        JSON.stringify(data.user)
      );

      if (data.user.role === "admin") {
  navigate("/admin", { replace: true });
} else {
  navigate("/staff", { replace: true });
}
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to login."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090d] px-5 py-12 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111116] p-7 sm:p-9">
        <Link to="/" className="text-xl font-black tracking-tighter">
          CINE<span className="text-red-500">MAX</span>
        </Link>

        <p className="mt-8 text-xs font-bold uppercase tracking-[0.3em] text-red-500">
          Management Portal
        </p>

        <h1 className="mt-3 text-3xl font-black">
          Staff <span className="text-red-500">Login</span>
        </h1>

        <p className="mt-2 text-sm text-zinc-400">
          Sign in with your CINEMAX staff or admin account.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label
              htmlFor="staff-email"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Email address
            </label>

            <input
              id="staff-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-sm text-white outline-none focus:border-red-500"
              placeholder="staff@example.com"
              required
            />
          </div>

          <div>
            <label
              htmlFor="staff-password"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Password
            </label>

            <input
              id="staff-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-sm text-white outline-none focus:border-red-500"
              placeholder="Enter your password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-red-600 px-5 py-3.5 text-sm font-bold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <Link
          to="/"
          className="mt-6 block text-center text-sm text-zinc-500 transition hover:text-white"
        >
          ← Back to CINEMAX
        </Link>
      </div>
    </div>
  );
}

export default StaffLogin;
