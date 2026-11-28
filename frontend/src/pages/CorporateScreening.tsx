
import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link } from "react-router-dom";

const API_URL = "http://localhost:3000/api/corporate-screening";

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
    "w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-red-500";

  const labelClass =
    "mb-2 block text-sm font-medium text-zinc-300";

  return (
    <div className="min-h-screen bg-[#09090d] px-5 py-12 text-white sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/"
          className="text-sm font-semibold text-zinc-400 transition hover:text-red-500"
        >
          ← Back to CINEMAX
        </Link>

        <div className="mt-8 rounded-2xl border border-white/10 bg-[#111116] p-6 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-red-500">
            Private Cinema Experience
          </p>

          <h1 className="mt-3 text-3xl font-black sm:text-4xl">
            Corporate <span className="text-red-500">Screening</span>
          </h1>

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
                  className={inputClass}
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
                  className={inputClass}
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
  );
}

export default CorporateScreening;
