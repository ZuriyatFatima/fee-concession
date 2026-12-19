import { useLocation, useNavigate } from "react-router-dom";
import AuthPanel from "../components/AuthPanel";

// Log in or sign up, then go back to the page the user came from
function LoginPage({ onAuth }) {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/requests";

  return (
    <div className="page page-narrow">
      <AuthPanel
        onAuth={(data) => {
          onAuth(data);
          navigate(from, { replace: true });
        }}
        onClose={() => navigate("/")}
      />
    </div>
  );
}

export default LoginPage;
