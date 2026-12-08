
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config/api";

const API_URL = `${API_BASE}/corporate-screening`;

type RequestStatus = "pending" | "contacted" | "approved" | "rejected";

interface ScreeningRequest {
  request_id: number;
  full_name: string;
  email: string;
  phone: string;
  preferred_date: string;
  preferred_time: string;
  expected_attendees: number;
  preferred_cinema: string | null;
  message: string | null;
  status: RequestStatus;
  staff_notes: string | null;
  created_at: string;
}

interface StaffUser {
  full_name?: string;
  email: string;
  role: "staff" | "admin";
}

const statuses: RequestStatus[] = [
  "pending",
  "contacted",
  "approved",
  "rejected",
];

function CorporateScreeningManagement() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState<ScreeningRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState<number | null>(null);
  const [success, setSuccess] = useState("");

  const [user, setUser] = useState<StaffUser | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [updatedStatuses, setUpdatedStatuses] = useState<
    Record<number, RequestStatus>
  >({});

  const token = sessionStorage.getItem("cinemax_token");

  const logout = () => {
    sessionStorage.removeItem("cinemax_token");
    sessionStorage.removeItem("cinemax_user");
    navigate("/staff/login", { replace: true });
  };

  const loadRequests = useCallback(async () => {
    if (!token) {
      navigate("/staff/login", { replace: true });
      return;
    }

    setLoading(true);
    setError("");

    try {
      const query =
        statusFilter === "all"
          ? ""
          : `?status=${encodeURIComponent(statusFilter)}`;

      const response = await fetch(`${API_URL}${query}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        throw new Error(
          data.error || "Your session is invalid or access is denied."
        );
      }

      if (!response.ok) {
        throw new Error(data.error || "Unable to load requests.");
      }

      setRequests(data.requests);

      setNotes((previous) => {
        const next = { ...previous };

        for (const request of data.requests as ScreeningRequest[]) {
          if (next[request.request_id] === undefined) {
            next[request.request_id] = request.staff_notes || "";
          }
        }

        return next;
      });

      setUpdatedStatuses((previous) => {
        const next = { ...previous };

        for (const request of data.requests as ScreeningRequest[]) {
          next[request.request_id] = request.status;
        }

        return next;
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load requests."
      );
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, navigate]);

  useEffect(() => {
    const storedUser = sessionStorage.getItem("cinemax_user");

    if (!token || !storedUser) {
      navigate("/staff/login", { replace: true });
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser) as StaffUser;

      if (!["staff", "admin"].includes(parsedUser.role)) {
        logout();
        return;
      }

      setUser(parsedUser);
      void loadRequests();
    } catch {
      logout();
    }
    // Initial authentication and request loading
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  useEffect(() => {
    if (user) {
      void loadRequests();
    }
  }, [statusFilter, user, loadRequests]);

  const updateRequest = async (requestId: number) => {
    if (!token) {
      logout();
      return;
    }

    setSavingId(requestId);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/${requestId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: updatedStatuses[requestId],
          staff_notes: notes[requestId] ?? "",
        }),
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        throw new Error(data.error || "Access denied.");
      }

      if (!response.ok) {
        throw new Error(data.error || "Unable to update request.");
      }

      setSuccess(`Request #${requestId} updated successfully.`);
      await loadRequests();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update request."
      );
    } finally {
      setSavingId(null);
    }
  };

  const formatDate = (date: string) => {
    const value = date.slice(0, 10);
    const [year, month, day] = value.split("-");

    return `${day}/${month}/${year}`;
  };

  const formatTime = (time: string) => time.slice(0, 5);

  const statusClass = (status: RequestStatus) => {
    switch (status) {
      case "approved":
        return "border-emerald-500/30 bg-emerald-500/10 text-emerald-400";
      case "rejected":
        return "border-red-500/30 bg-red-500/10 text-red-400";
      case "contacted":
        return "border-blue-500/30 bg-blue-500/10 text-blue-400";
      default:
        return "border-amber-500/30 bg-amber-500/10 text-amber-400";
    }
  };

  return (
    <div className="min-h-screen bg-[#09090d] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xl font-black">
              CINE<span className="text-red-500">MAX</span>
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Corporate Screening Management
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">
                {user?.full_name || user?.email}
              </p>
              <p className="text-xs uppercase text-red-400">
                {user?.role}
              </p>
            </div>

            <button
              onClick={logout}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:border-red-500 hover:text-white"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="py-9">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-red-500">
                Management Dashboard
              </p>

              <h1 className="mt-2 text-3xl font-black sm:text-4xl">
                Screening <span className="text-red-500">Requests</span>
              </h1>

              <p className="mt-2 text-sm text-zinc-400">
                Review and manage private screening requests.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadRequests()}
              disabled={loading}
              className="rounded-lg border border-white/10 px-4 py-2.5 text-sm font-semibold transition hover:border-red-500 disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <label
              htmlFor="status-filter"
              className="text-sm text-zinc-400"
            >
              Filter by status:
            </label>

            <select
              id="status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-white/10 bg-[#111116] px-4 py-2.5 text-sm text-white outline-none focus:border-red-500"
            >
              <option value="all">All requests</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>

            <span className="text-sm text-zinc-500">
              {requests.length} requests shown
            </span>
          </div>

          {success && (
            <div
              role="status"
              className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300"
            >
              {success}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          {loading && (
            <p className="py-12 text-center text-sm text-zinc-400">
              Loading screening requests...
            </p>
          )}

          {!loading && !error && requests.length === 0 && (
            <div className="mt-8 rounded-2xl border border-white/10 bg-[#111116] px-6 py-16 text-center">
              <h2 className="text-xl font-bold">No requests found</h2>
              <p className="mt-2 text-sm text-zinc-400">
                There are no corporate screening requests for this filter.
              </p>
            </div>
          )}

          {!loading && requests.length > 0 && (
            <div className="mt-7 space-y-5">
              {requests.map((request) => (
                <article
                  key={request.request_id}
                  className="rounded-2xl border border-white/10 bg-[#111116] p-5 sm:p-7"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                        Request #{request.request_id}
                      </p>

                      <h2 className="mt-2 text-xl font-bold">
                        {request.full_name}
                      </h2>

                      <p className="mt-1 text-sm text-zinc-400">
                        {request.email}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusClass(request.status)}`}
                    >
                      {request.status}
                    </span>
                  </div>

                  <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <p className="text-xs text-zinc-500">Phone</p>
                      <p className="mt-1 text-sm font-medium">
                        {request.phone}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-zinc-500">
                        Preferred date
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {formatDate(request.preferred_date)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-zinc-500">
                        Preferred time
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {formatTime(request.preferred_time)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-zinc-500">
                        Expected attendees
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {request.expected_attendees}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-zinc-500">
                        Preferred cinema
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {request.preferred_cinema || "Not specified"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-zinc-500">
                        Submitted
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {new Date(request.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {request.message && (
                    <div className="mt-5 rounded-xl bg-black/30 p-4">
                      <p className="text-xs font-semibold text-zinc-500">
                        Customer message
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-300">
                        {request.message}
                      </p>
                    </div>
                  )}

                  <div className="mt-6 grid gap-5 border-t border-white/10 pt-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`status-${request.request_id}`}
                        className="mb-2 block text-sm font-semibold text-zinc-300"
                      >
                        Update status
                      </label>

                      <select
                        id={`status-${request.request_id}`}
                        value={
                          updatedStatuses[request.request_id] ||
                          request.status
                        }
                        onChange={(event) =>
                          setUpdatedStatuses((previous) => ({
                            ...previous,
                            [request.request_id]: event.target.value as RequestStatus,
                          }))
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-sm text-white outline-none focus:border-red-500"
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`notes-${request.request_id}`}
                        className="mb-2 block text-sm font-semibold text-zinc-300"
                      >
                        Internal staff notes
                      </label>

                      <textarea
                        id={`notes-${request.request_id}`}
                        value={notes[request.request_id] ?? ""}
                        onChange={(event) =>
                          setNotes((previous) => ({
                            ...previous,
                            [request.request_id]: event.target.value,
                          }))
                        }
                        maxLength={2000}
                        rows={3}
                        className="w-full resize-y rounded-xl border border-white/10 bg-[#09090d] px-4 py-3 text-sm text-white outline-none focus:border-red-500"
                        placeholder="Add internal notes..."
                      />
                    </div>
                  </div>

                  <div className="mt-5 flex justify-end">
                    <button
                      onClick={() => void updateRequest(request.request_id)}
                      disabled={savingId === request.request_id}
                      className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingId === request.request_id
                        ? "Saving..."
                        : "Save Changes"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default CorporateScreeningManagement;
