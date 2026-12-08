
import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { API_BASE } from "../config/api";

const API_URL = `${API_BASE}/corporate-screening`;

function getToday() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function CorporateScreening() {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    preferred_date: "",
    preferred_time: "",
    expected_attendees: "20",
    preferred_cinema: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const handleChange = (
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setLoading(true);
    setSuccess("");
    setError("");

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          expected_attendees: Number(form.expected_attendees),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to submit your request."
        );
      }

      setSuccess(
        `Your request has been submitted successfully! Reference number: ${data.request.request_id}`
      );

      setForm({
        full_name: "",
        email: "",
        phone: "",
        preferred_date: "",
        preferred_time: "",
        expected_attendees: "20",
        preferred_cinema: "",
        message: "",
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-red-500 focus:ring-0";

  const labelClass =
    "mb-2 block text-sm font-medium text-zinc-300";

  return (
    <div className="min-h-screen bg-[#09090d] text-white">
      <Navbar />
      <main className="px-5 py-12 sm:px-8 lg:py-16">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-400 transition hover:text-red-400">
          <span aria-hidden="true">←</span> Back to CINEMAX
        </Link>

        <div className="mt-7 grid gap-6 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
          <aside className="pt-4 lg:sticky lg:top-28">
            <p className="text-xs font-black uppercase tracking-[0.28em] text-red-400">A cinema of your own</p>
            <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-5xl">Make it a <span className="text-red-500">private</span> screening.</h1>
            <p className="mt-5 text-sm leading-7 text-zinc-400">Host a company event, celebrate a special occasion or bring your group together for a private movie experience.</p>
            <div className="mt-8 space-y-4">
              {[["01", "Tell us about your event"], ["02", "Choose your preferred date"], ["03", "Our team will contact you"]].map(([n, label]) => (
                <div key={n} className="flex items-center gap-4 border-t border-white/10 pt-4">
                  <span className="text-xs font-black tracking-widest text-red-400">{n}</span>
                  <span className="text-sm font-medium text-zinc-300">{label}</span>
                </div>
              ))}
            </div>
          </aside>

          <div className="rounded-3xl border border-white/10 bg-[#121218] p-6 shadow-2xl shadow-black/30 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-red-500">
            Private Cinema Experience
          </p>

          <h2 className="mt-3 text-2xl font-black sm:text-3xl">
            Screening request <span className="text-red-500">form</span>
          </h2>

          <p className="mt-3 text-sm leading-6 text-zinc-400">
            Planning a private movie screening for your company,
            organisation or group? Send us your request and our team
            will contact you to discuss the arrangements.
          </p>

          {success && (
            <div
              role="status"
              className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300"
            >
              {success}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="full_name">
                  Full name *
                </label>

                <input
                  id="full_name"
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Your full name"
                  maxLength={100}
                  autoComplete="name"
                  required
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="email">
                  Email address *
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="you@example.com"
                  maxLength={255}
                  autoComplete="email"
                  required
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="phone">
                  Phone number *
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="+358 ..."
                  maxLength={30}
                  autoComplete="tel"
                  required
                />
              </div>

              <div>
                <label
                  className={labelClass}
                  htmlFor="expected_attendees"
                >
                  Expected attendees *
                </label>

                <input
                  id="expected_attendees"
                  name="expected_attendees"
                  type="number"
                  min="1"
                  max="1000"
                  value={form.expected_attendees}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="preferred_date">
                  Preferred date *
                </label>

                <input
                  id="preferred_date"
                  name="preferred_date"
                  type="date"
                  min={getToday()}
                  value={form.preferred_date}
                  onChange={handleChange}
                  className={`${inputClass} date-time-input`}
                  required
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="preferred_time">
                  Preferred time *
                </label>

                <input
                  id="preferred_time"
                  name="preferred_time"
                  type="time"
                  value={form.preferred_time}
                  onChange={handleChange}
                  className={`${inputClass} date-time-input`}
                  required
                />
              </div>
            </div>

            <div>
              <label className={labelClass} htmlFor="preferred_cinema">
                Preferred cinema
              </label>

              <input
                id="preferred_cinema"
                name="preferred_cinema"
                value={form.preferred_cinema}
                onChange={handleChange}
                className={inputClass}
                placeholder="Enter your preferred cinema or location"
                maxLength={150}
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="message">
                Additional information
              </label>

              <textarea
                id="message"
                name="message"
                value={form.message}
                onChange={handleChange}
                className={`${inputClass} min-h-32 resize-y`}
                placeholder="Tell us about your event or any special requirements..."
                maxLength={2000}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-red-600 px-6 py-4 text-sm font-bold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Submitting..."
                : "Submit Screening Request"}
            </button>

            <p className="text-center text-xs text-zinc-500">
              Submitting this form does not confirm a booking.
              Our team will contact you regarding availability.
            </p>
          </form>
          </div>
        </div>
      </div>
      </main>
      <footer id="contact" className="border-t border-white/10 px-5 py-7 text-center text-xs text-zinc-500 sm:px-8">
        <span className="font-black text-white">CINE<span className="text-red-500">MAX</span></span> · Your cinema experience.
      </footer>
    </div>
  );
}

export default CorporateScreening;
