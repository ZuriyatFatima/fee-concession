import { useState } from "react";
import { apiFetch } from "../api";

// Login / register form. Calls onAuth({ token, user }) when it succeeds.
function AuthPanel({ onAuth, onClose }) {
  const [mode, setMode] = useState("login"); // "login" or "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const body = mode === "register" ? { name, email, password } : { email, password };
      const data = await apiFetch(`/api/auth/${mode}`, { method: "POST", body });
      onAuth(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setMode(mode === "login" ? "register" : "login");
    setError("");
  }

  return (
    <section className="panel panel-auth" id="auth-panel">
      <div className="panel-head">
        <h2>{mode === "login" ? "Log in" : "Create an account"}</h2>
        <button type="button" className="link-button" onClick={onClose}>Close</button>
      </div>
      <p className="quiet">An account lets you send requests and follow their progress.</p>

      <form onSubmit={handleSubmit} className="form">
        {mode === "register" && (
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          </label>
        )}
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label>
          <span>
            Password{mode === "register" && <span className="field-hint"> (at least 8 characters)</span>}
          </span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            required
          />
        </label>
        <button type="submit" className="button-primary" disabled={loading}>
          {loading ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>

      {error && <p className="form-error" role="alert">{error}</p>}

      <p className="quiet switch-mode">
        {mode === "login" ? "New here? " : "Already have an account? "}
        <button type="button" className="link-button" onClick={switchMode}>
          {mode === "login" ? "Create an account" : "Log in"}
        </button>
      </p>
    </section>
  );
}

export default AuthPanel;
