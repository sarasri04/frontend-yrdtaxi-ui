import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/pages.css";
import { API_BASE, ROLES, getErrorMessage } from "../services/auth";
import { normalizeMobile } from "../utils/phone";

// Admin accounts must be created by an existing admin / the backend,
// never through public self-registration.
const SELF_REGISTER_ROLES = [ROLES.CUSTOMER, ROLES.DRIVER];

const RESEND_SECONDS = 30;

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    otp: "",
    email: "",
    password: "",
    role: ROLES.CUSTOMER,
  });
  const [otpSentTo, setOtpSentTo] = useState(null); // mobile the code was sent to
  const [resendIn, setResendIn] = useState(0);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({
      ...f,
      [name]: name === "otp" ? value.replace(/\D/g, "").slice(0, 6) : value,
    }));
    // A new number needs a new code.
    if (name === "phone" && otpSentTo && normalizeMobile(value) !== otpSentTo) {
      setOtpSentTo(null);
      setInfo("");
    }
  };

  const sendOtp = async () => {
    const phone = normalizeMobile(form.phone);
    if (!phone) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSending(true);
    setError("");
    setInfo("");

    try {
      await axios.post(`${API_BASE}/api/auth/register/send-otp`, { phone });
      setOtpSentTo(phone);
      setResendIn(RESEND_SECONDS);
      setInfo(`We sent a 6-digit code to ${phone}.`);
    } catch (err) {
      setError(getErrorMessage(err, "Could not send the code. Please try again."));
    } finally {
      setSending(false);
    }
  };

  const registerUser = async (e) => {
    e.preventDefault();

    if (loading) return;

    const phone = normalizeMobile(form.phone);

    if (!phone) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (otpSentTo !== phone) {
      setError("Please verify your mobile number: tap \"Send code\" first.");
      return;
    }

    if (form.otp.length !== 6) {
      setError("Enter the 6-digit code sent to your mobile.");
      return;
    }

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await axios.post(`${API_BASE}/api/auth/register`, {
        name: form.name.trim(),
        phone,
        otp: form.otp,
        email: form.email.trim(),
        password: form.password,
        role: SELF_REGISTER_ROLES.includes(form.role)
          ? form.role
          : ROLES.CUSTOMER,
      });

      alert(`${res.data?.message || "Register successful"} ✅\nLog in with your mobile number or email.`);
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
        <p style={{ marginTop: 0 }}>
          Booked with us before? Register with the same mobile number and your
          earlier bookings appear in your account.
        </p>

        {error && (
          <p role="alert" style={{ color: "#dc2626" }}>
            {error}
          </p>
        )}
        {info && !error && (
          <p role="status" style={{ color: "#15803d" }}>
            {info}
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

          <div style={{ display: "flex", gap: 8 }}>
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              placeholder="Mobile number"
              autoComplete="tel"
              value={form.phone}
              onChange={handleChange}
              required
              style={{ flex: 1 }}
            />
            <button
              type="button"
              className="confirm-booking-btn"
              style={{ width: "auto", marginTop: 0, padding: "0 14px" }}
              onClick={sendOtp}
              disabled={sending || resendIn > 0}
            >
              {sending
                ? "Sending..."
                : resendIn > 0
                  ? `Resend in ${resendIn}s`
                  : otpSentTo
                    ? "Resend code"
                    : "Send code"}
            </button>
          </div>

          {otpSentTo && (
            <>
              <br />
              <input
                name="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6-digit code"
                value={form.otp}
                onChange={handleChange}
                required
              />
            </>
          )}

          <br /><br />

          <input
            name="email"
            type="email"
            placeholder="Email (optional)"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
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
