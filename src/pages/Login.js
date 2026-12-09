import React, { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/pages.css";
import {
  API_BASE,
  getErrorMessage,
  getRole,
  homeForRole,
  isLoggedIn,
  saveSession,
} from "../services/auth";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sessionExpired =
    new URLSearchParams(location.search).get("expired") === "1";

  // Already logged in → go to the role's home page.
  if (isLoggedIn()) {
    return <Navigate to={homeForRole(getRole())} replace />;
  }

  const loginUser = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const res = await axios.post(`${API_BASE}/api/auth/login`, {
        email: email.trim(),
        password,
      });

      if (!saveSession(res.data)) {
  setError(
    "Login failed: server must return a valid token and user role."
  );
  return;
}

      // Return to the protected page the user originally asked for.
      // If their role can't access it, ProtectedRoute sends them home.
      const from = location.state?.from?.pathname;
      const home = homeForRole(res.data.role);

      navigate(from && from !== "/login" ? from : home, { replace: true });
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, "Invalid mobile/email or password."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="calculate-page">
      <div className="fare-summary-card">

        <img
          src="/logo.png"
          className="login-logo"
          alt="YRD TAXI"
        />

        <h2>Welcome to YRD TAXI</h2>

        {sessionExpired && !error && (
          <p style={{ color: "#d97706" }}>
            Your session has expired. Please log in again.
          </p>
        )}

        {error && (
          <p role="alert" style={{ color: "#dc2626" }}>
            {error}
          </p>
        )}

        <form onSubmit={loginUser}>
          <input
            type="text"
            placeholder="Mobile number or email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <br /><br />

          <input
            type="password"
            placeholder="Password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <br /><br />

          <button
            className="confirm-booking-btn"
            type="submit"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p>
          New to YRD TAXI? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
