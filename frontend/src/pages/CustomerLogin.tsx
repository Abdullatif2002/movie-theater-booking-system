
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { API_BASE } from "../config/api";

const API_URL = `${API_BASE}/auth/login`;

function CustomerLogin() {
  const navigate = useNavigate();
  const location = useLocation();

  // Return to the page that required customer authentication.
  const from = (location.state as { from?: string } | null)?.from;

  const returnTo =
    from && from.startsWith("/") && !from.startsWith("//")
      ? from
      : "/account";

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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed.");
      }

      if (data.user?.role !== "customer") {
        throw new Error("Please use a customer account.");
      }

      if (typeof data.token !== "string" || !data.token) {
        throw new Error("Login token was not returned.");
      }

      sessionStorage.setItem("cinemax_token", data.token);
      sessionStorage.setItem("cinemax_user", JSON.stringify(data.user));

      // Return to the original booking page after successful login.
      navigate(returnTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090d] px-5 py-12 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111116] p-7 sm:p-9">
        <Link to="/" className="text-xl font-black">
          CINE<span className="text-red-500">MAX</span>
        </Link>

        <h1 className="mt-8 text-3xl font-black">
          Customer <span className="text-red-500">Login</span>
        </h1>

        <p className="mt-2 text-sm text-zinc-400">
          Sign in to manage your CINEMAX bookings.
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
              htmlFor="customer-email"
              className="mb-2 block text-sm text-zinc-300"
            >
              Email address
            </label>

            <input
              id="customer-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-sm outline-none focus:border-red-500"
              required
            />
          </div>

          <div>
            <label
              htmlFor="customer-password"
              className="mb-2 block text-sm text-zinc-300"
            >
              Password
            </label>

            <input
              id="customer-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-sm outline-none focus:border-red-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-red-600 px-5 py-3.5 text-sm font-bold hover:bg-red-500 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-400">
          New to CINEMAX? <Link to="/customer/register" className="font-semibold text-red-400 hover:text-red-300">Create an account</Link>
        </p>

        <Link
          to="/"
          className="mt-4 block text-center text-sm text-zinc-500 hover:text-white"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default CustomerLogin;
