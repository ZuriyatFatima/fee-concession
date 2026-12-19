import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import NeedLogin from "../components/NeedLogin";
import { CATEGORIES } from "../constants";

// Checks every field before sending. Returns an object like { title: "message" } (empty if all fine).
function validate(f) {
  const errors = {};
  const title = f.title.trim();
  if (title.length < 3) errors.title = "Title must be at least 3 characters.";
  else if (title.length > 80) errors.title = "Title must be 80 characters or less.";

  if (f.amount === "") errors.amount = "Enter the amount you are asking for.";
  else {
    const n = Number(f.amount);
    if (!Number.isInteger(n) || n < 1) errors.amount = "Enter a whole number of rupees, 1 or more.";
    else if (n > 10000000) errors.amount = "The amount cannot be more than Rs 10,000,000.";
  }
  if (f.details.length > 500) errors.details = "Details must be 500 characters or less.";
  return errors;
}

// The form page: send a new fee concession request
function NewRequestPage({ user, token, authChecked }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: "", category: "financial_hardship", amount: "", details: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  // Re-check one field when the user leaves it
  const checkField = (field) => () => setErrors((prev) => ({ ...prev, [field]: validate(form)[field] }));

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      await apiFetch("/api/requests", {
        method: "POST",
        token,
        body: { title: form.title.trim(), category: form.category, amount: Number(form.amount), details: form.details },
      });
      navigate("/requests", { state: { notice: "Request sent. It starts as Submitted, and the accounts office will review it." } });
    } catch (err) {
      setServerError(err.status === 401 ? "Your session has expired. Please log in again." : err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!authChecked) return <div className="page"><p className="quiet">Loading…</p></div>;
  if (!user) return <NeedLogin what="send a request" />;
  if (user.role === "admin") {
    return (
      <div className="page page-narrow">
        <h1>Admins review requests</h1>
        <p className="lede">Only students send requests. You can review them on the requests page.</p>
        <button type="button" className="button-primary" onClick={() => navigate("/requests")}>Go to requests</button>
      </div>
    );
  }

  const field = (name) => ({
    "aria-invalid": errors[name] ? "true" : undefined,
    "aria-describedby": `${name}-error`,
    onBlur: checkField(name),
  });
  // The error line always takes up space, so the form does not jump (and miss a click) when an error appears or goes away
  const fieldError = (name) => (
    <span className="field-error" id={`${name}-error`} role={errors[name] ? "alert" : undefined}>
      {errors[name] || ""}
    </span>
  );

  return (
    <div className="page page-narrow">
      <h1>New request</h1>
      <p className="lede">Tell the accounts office how much concession you need and why.</p>

      <form onSubmit={handleSubmit} className="form form-page" noValidate>
        <label>
          Title
          <input placeholder="e.g. Fall 2026 fee concession" value={form.title} maxLength={80} onChange={set("title")} {...field("title")} />
          {fieldError("title")}
        </label>
        <label>
          Category
          <select value={form.category} onChange={set("category")}>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </label>
        <label>
          Amount you are asking for, in rupees
          <input
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            placeholder="25000"
            value={form.amount}
            onChange={set("amount")}
            {...field("amount")}
          />
          {fieldError("amount")}
        </label>
        <label>
          <span>
            Details <span className="field-hint">(optional)</span>
          </span>
          <textarea rows={4} value={form.details} maxLength={500} onChange={set("details")} {...field("details")} />
          {fieldError("details")}
        </label>

        {serverError && <p className="form-error" role="alert">{serverError}</p>}
        <div className="form-actions">
          <button type="submit" className="button-primary" disabled={loading}>
            {loading ? "Sending…" : "Send request"}
          </button>
          <button type="button" className="link-button" onClick={() => navigate("/requests")}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default NewRequestPage;
