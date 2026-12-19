import { Link } from "react-router-dom";
import { STATUSES } from "../constants";

const STEP_TEXT = {
  submitted: "You send the request with an amount and a reason.",
  under_review: "The accounts office checks your request.",
  approved: "Your concession is approved.",
};

function HomePage({ user }) {
  return (
    <div className="page page-narrow">
      <section className="intro">
        <h1>Need help with your fees?</h1>
        <p className="lede">
          Send a fee concession request and follow it until it is decided. Every request is reviewed by the accounts office.
        </p>
        <div className="intro-actions">
          {user?.role !== "admin" && <Link to="/requests/new" className="button-primary button-link">New request</Link>}
          <Link to="/requests" className="link-button">
            {user?.role === "admin" ? "Review requests" : user ? "See your requests" : "Log in to see your requests"}
          </Link>
        </div>
      </section>

      <section className="steps" aria-label="How a request moves">
        <h2>How a request moves</h2>
        <ol>
          {STATUSES.map((s) => (
            <li key={s.value}>
              <strong>{s.label}</strong>
              <span>{STEP_TEXT[s.value]}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export default HomePage;
