import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { apiFetch } from "./api";
import HomePage from "./pages/HomePage";
import RequestsPage from "./pages/RequestsPage";
import NewRequestPage from "./pages/NewRequestPage";
import LoginPage from "./pages/LoginPage";

const TOKEN_KEY = "feedesk_token";

function readSavedToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function Logo() {
  return (
    <svg className="logo-mark" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M7 3h12l6 6v20H7Z" />
      <path className="logo-check" d="m11.5 18.5 3.5 3.5 6-6.5" />
    </svg>
  );
}

function NotFound() {
  return (
    <div className="page page-narrow">
      <h1>Page not found</h1>
      <p className="lede">That address does not exist. <Link to="/">Go to the home page</Link>.</p>
    </div>
  );
}

// The shell: top bar, login state, and which page to show for each address
function App() {
  const navigate = useNavigate();
  const [backendUp, setBackendUp] = useState(null);
  const [token, setToken] = useState(readSavedToken);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(!readSavedToken()); // true once we know who is logged in

  // On page load: is the backend up?
  useEffect(() => {
    apiFetch("/api/health")
      .then((data) => setBackendUp(data.status === "ok"))
      .catch(() => setBackendUp(false));
  }, []);

  // If we have a saved token, ask the backend who it belongs to.
  // Only log out if the backend says the token is invalid (401), not when it is just unreachable.
  useEffect(() => {
    if (!token) return;
    apiFetch("/api/auth/me", { token })
      .then((data) => setUser(data.user))
      .catch((err) => {
        if (err.status === 401) logout();
      })
      .finally(() => setAuthChecked(true));
  }, [token]);

  function handleAuth({ token: newToken, user: newUser }) {
    try {
      localStorage.setItem(TOKEN_KEY, newToken);
    } catch {
      // storage unavailable: stay logged in for this visit only
    }
    setToken(newToken);
    setUser(newUser);
    setAuthChecked(true);
  }

  function logout() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore
    }
    setToken(null);
    setUser(null);
    setAuthChecked(true);
  }

  const session = { user, token, authChecked };

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link className="brand" to="/">
            <Logo />
            FeeDesk
          </Link>
          <nav className="nav" aria-label="Main">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/requests">Requests</NavLink>
          </nav>
          <div className="topbar-right">
            <span className={`status ${backendUp ? "on" : backendUp === false ? "off" : ""}`}>
              {backendUp === null ? "Connecting…" : backendUp ? "Online" : "Offline"}
            </span>
            {user ? (
              <span className="account">
                <span className="account-name">{user.name}</span>
                {user.role === "admin" && <span className="role-badge">Admin</span>}
                <button
                  className="link-button"
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                >
                  Log out
                </button>
              </span>
            ) : (
              <Link className="link-button" to="/login">Log in</Link>
            )}
          </div>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<HomePage user={user} />} />
        <Route path="/login" element={<LoginPage onAuth={handleAuth} />} />
        <Route path="/requests" element={<RequestsPage {...session} />} />
        <Route path="/requests/new" element={<NewRequestPage {...session} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>

      <footer className="footer">FeeDesk is a student project for Advanced Web Technologies (CSC337).</footer>
    </>
  );
}

export default App;
