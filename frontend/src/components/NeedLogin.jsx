import { Link, useLocation } from "react-router-dom";

// Shown instead of a page that needs an account. After logging in, the user comes back to the page they wanted.
function NeedLogin({ what }) {
  const location = useLocation();
  return (
    <div className="page page-narrow">
      <h1>Log in to continue</h1>
      <p className="lede">You need an account to {what}.</p>
      <Link className="button-primary button-link" to="/login" state={{ from: location.pathname + location.search }}>
        Log in or sign up
      </Link>
    </div>
  );
}

export default NeedLogin;
