import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/pages.css";
import { API_BASE, ROLES, getErrorMessage } from "../services/auth";

// Admin accounts must be created by an existing admin / the backend,
// never through public self-registration.
const SELF_REGISTER_ROLES = [ROLES.CUSTOMER, ROLES.DRIVER];

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: ROLES.CUSTOMER,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const registerUser = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await axios.post(`${API_BASE}/api/auth/register`, {
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        role: SELF_REGISTER_ROLES.includes(form.role)
          ? form.role
          : ROLES.CUSTOMER,
      });

      alert("Register Successful ✅");
      navigate("/login");
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, "Registration failed. Please try again."));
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

        <h2>YRD TAXI Register</h2>

        {error && (
          <p role="alert" style={{ color: "#dc2626" }}>
            {error}
          </p>
        )}

        <form onSubmit={registerUser}>
          <input
            name="name"
            placeholder="Name"
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <br /><br />

          <input
            name="email"
            type="email"
            placeholder="Email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            required
          />

          <br /><br />

          <input
            name="password"
            type="password"
            placeholder="Password (min 6 characters)"
            autoComplete="new-password"
            minLength={6}
            value={form.password}
            onChange={handleChange}
            required
          />

          <br /><br />

          <select name="role" value={form.role} onChange={handleChange}>
            <option value={ROLES.CUSTOMER}>Customer</option>
            <option value={ROLES.DRIVER}>Driver</option>
          </select>

          <br /><br />

          <button
            className="confirm-booking-btn"
            type="submit"
            disabled={loading}
          >
            {loading ? "Registering..." : "Register"}
          </button>
        </form>

        <p>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
