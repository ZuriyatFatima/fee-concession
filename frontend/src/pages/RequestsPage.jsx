import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { apiFetch } from "../api";
import NeedLogin from "../components/NeedLogin";
import { STATUSES, categoryLabel, statusLabel } from "../constants";

const formatDate = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const formatAmount = (n) => `Rs ${n.toLocaleString("en-PK")}`;

// Table of requests. A student sees only their own; an admin sees everyone's and can move them forward or delete them.
function RequestsPage({ user, token, authChecked }) {
  const location = useLocation();
  const [statusFilter, setStatusFilter] = useState("");
  const [requests, setRequests] = useState([]);
  const [pendingByCategory, setPendingByCategory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0); // change it to load the table again
  const isAdmin = user?.role === "admin";
  const notice = location.state?.notice;

  // Get the requests (and, for an admin, the statistics) whenever the filter changes or an action finishes
  useEffect(() => {
    if (!token || !user) return;
    let cancelled = false;
    const query = statusFilter ? `?status=${statusFilter}` : "";
    apiFetch(`/api/requests${query}`, { token })
      .then((data) => {
        if (cancelled) return;
        setRequests(data.requests);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    if (isAdmin) {
      apiFetch("/api/requests/stats/pending-by-category", { token })
        .then((data) => {
          if (!cancelled) setPendingByCategory(data.pendingByCategory);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [token, user, statusFilter, isAdmin, reloadKey]);

  // Refresh the table every 5 seconds, so a change made in another window (for example the admin approving a request)
  // shows up here without logging out or refreshing. It pauses while this browser tab is hidden.
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") setReloadKey((k) => k + 1);
    }, 5000);
    return () => clearInterval(timer);
  }, [user]);

  function reload() {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }

  async function moveForward(request, next) {
    setBusyId(request.id);
    setError("");
    try {
      await apiFetch(`/api/requests/${request.id}`, { method: "PUT", token, body: { status: next.value } });
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(request) {
    if (!window.confirm(`Delete "${request.title}"? This cannot be undone.`)) return;
    setBusyId(request.id);
    setError("");
    try {
      await apiFetch(`/api/requests/${request.id}`, { method: "DELETE", token });
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (!authChecked) return <div className="page"><p className="quiet">Loading…</p></div>;
  if (!user) return <NeedLogin what="see requests" />;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{isAdmin ? "All requests" : "Your requests"}</h1>
          <p className="lede">
            {isAdmin
              ? "Review each request and move it forward one step at a time."
              : "Requests you have sent. The accounts office reviews each one."}
          </p>
        </div>
        {!isAdmin && <Link to="/requests/new" className="button-primary button-link">New request</Link>}
      </div>

      {notice && <p className="form-success" role="status">{notice}</p>}

      {isAdmin && (
        <section className="stats" aria-label="Requests waiting for a decision">
          <h2>Waiting for approval</h2>
          {pendingByCategory.length === 0 ? (
            <p className="quiet">Nothing is waiting.</p>
          ) : (
            <ul>
              {pendingByCategory.map((c) => (
                <li key={c.category}>
                  <strong>{c.pending}</strong> {categoryLabel(c.category)}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="filter">
        <label htmlFor="status-filter">Show</label>
        <select
          id="status-filter"
          value={statusFilter}
          onChange={(e) => {
            setLoading(true);
            setStatusFilter(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <span className="quiet" aria-live="polite">
          {loading ? "Loading…" : `${requests.length} request${requests.length === 1 ? "" : "s"}`}
        </span>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      {!loading && requests.length === 0 && !error ? (
        <p className="empty">
          {statusFilter ? "No requests have this status." : "No requests yet."}{" "}
          {!statusFilter && !isAdmin && <Link to="/requests/new">Send a request</Link>}
        </p>
      ) : (
        requests.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <caption className="visually-hidden">Fee concession requests</caption>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Student</th>
                  <th scope="col">Title</th>
                  <th scope="col">Category</th>
                  <th scope="col" className="num">Amount</th>
                  <th scope="col">Date</th>
                  <th scope="col">Status</th>
                  {isAdmin && <th scope="col">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => {
                  const next = STATUSES[STATUSES.findIndex((s) => s.value === r.status) + 1];
                  return (
                    <tr key={r.id}>
                      <td className="mono">{String(r.id).slice(-6)}</td>
                      <td>{r.userName}</td>
                      <td>
                        <span className="cell-title">{r.title}</span>
                        {r.details && <span className="cell-sub">{r.details}</span>}
                      </td>
                      <td>{categoryLabel(r.category)}</td>
                      <td className="num">{formatAmount(r.amount)}</td>
                      <td>{formatDate(r.createdAt)}</td>
                      <td><span className={`badge badge-${r.status}`}>{statusLabel(r.status)}</span></td>
                      {isAdmin && (
                        <td className="actions">
                          {next && (
                            <button type="button" className="chip" disabled={busyId === r.id} onClick={() => moveForward(r, next)}>
                              {next.action}
                            </button>
                          )}
                          <button type="button" className="chip chip-danger" disabled={busyId === r.id} onClick={() => remove(r)}>
                            Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
}

export default RequestsPage;
