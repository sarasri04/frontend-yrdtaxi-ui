import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getUser, homeForRole, ROLES, saveSession } from "../services/auth";
import { apiPost, apiPut } from "../services/api";
import { normalizeMobile } from "../utils/phone";

const ROLE_LABEL = { CUSTOMER: "Customer", DRIVER: "Driver", ADMIN: "Admin" };

const RESEND_SECONDS = 30;

// Add a mobile (accounts registered with email only) or change it. The new
// number is proven with an SMS code; changing also needs the current password.
function MobileForm({ currentMobile, onSaved, onCancel }) {
  const changing = Boolean(currentMobile);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [sentTo, setSentTo] = useState(null);
  const [resendIn, setResendIn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const sendCode = async () => {
    const mobile = normalizeMobile(phone);
    if (!mobile) {
      setNotice({ type: "error", text: "Please enter a valid 10-digit mobile number." });
      return;
    }
    if (mobile === currentMobile) {
      setNotice({ type: "error", text: "This is already your mobile number." });
      return;
    }
    if (changing && !password) {
      setNotice({ type: "error", text: "Enter your current password to change your mobile number." });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await apiPost(
        "/account/phone/send-otp",
        { phone: mobile, currentPassword: changing ? password : undefined },
        "Could not send the code."
      );
      setSentTo(mobile);
      setOtp("");
      setResendIn(RESEND_SECONDS);
      setNotice({ type: "ok", text: `We sent a 6-digit code to ${mobile}.` });
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setNotice({ type: "error", text: "Enter the 6-digit code sent to your mobile." });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const account = await apiPut(
        "/account/phone",
        { phone: sentTo, otp, currentPassword: changing ? password : undefined },
        "Could not save the mobile number."
      );
      // New token: it carries the verified mobile used to find your bookings.
      saveSession(account);
      onSaved(account);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const changeNumber = (value) => {
    setPhone(value);
    if (sentTo && normalizeMobile(value) !== sentTo) {
      setSentTo(null);
      setNotice(null);
    }
  };

  return (
    <div className="panel">
      <h3>{changing ? "Change your mobile number" : "Add your mobile number"}</h3>
      <p className="muted">
        {changing
          ? "We'll send a code to the new number. Bookings you already have stay in your account."
          : "Log in with it, and see bookings made with this number (also ones made before you added it) in My Bookings."}
      </p>

      {notice && <p className={`notice notice-${notice.type}`}>{notice.text}</p>}

      <form onSubmit={save}>
        {changing && (
          <div className="toolbar">
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Current password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label="Current password"
            />
          </div>
        )}
        <div className="toolbar">
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder={changing ? "New mobile number" : "Mobile number"}
            value={phone}
            onChange={(e) => changeNumber(e.target.value)}
            aria-label="Mobile number"
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={sendCode}
            disabled={busy || resendIn > 0}
          >
            {resendIn > 0 ? `Resend in ${resendIn}s` : sentTo ? "Resend code" : "Send code"}
          </button>
        </div>

        {sentTo && (
          <div className="toolbar">
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6-digit code"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              aria-label="Verification code"
            />
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving…" : "Save mobile number"}
            </button>
          </div>
        )}
      </form>
      {onCancel && (
        <button type="button" className="btn btn-outline btn-sm" onClick={onCancel}>
          Cancel
        </button>
      )}
    </div>
  );
}

function ProfilePage() {
  // "user" is the login response saved by Login.js.
  const [user, setUser] = useState(() => getUser() || {});
  const [saved, setSaved] = useState(false);
  const [changingMobile, setChangingMobile] = useState(false);
  const initial = (user.name || user.email || "?").trim().charAt(0).toUpperCase();
  const mobile = user.mobile || user.phone;

  return (
    <div className="page page-narrow">
      <div className="page-head">
        <div>
          <h1>My Profile</h1>
          <p>Your account details.</p>
        </div>
      </div>

      {saved && (
        <p className="notice notice-ok">
          Mobile number saved. You can now log in with it, and bookings made with it are
          in My Bookings.
        </p>
      )}

      <div className="panel">
        <div className="profile-head">
          <div className="profile-avatar">{initial}</div>
          <div>
            <h3 style={{ margin: 0 }}>{user.name || "-"}</h3>
            <span className="muted">{ROLE_LABEL[user.role] || user.role}</span>
          </div>
        </div>

        <dl className="detail-list">
          <dt>Email</dt>
          <dd>{user.email || "-"}</dd>
          <dt>Mobile</dt>
          <dd>
            {mobile || "-"}
            {user.role === ROLES.CUSTOMER && mobile && !changingMobile && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ marginLeft: 10 }}
                onClick={() => {
                  setSaved(false);
                  setChangingMobile(true);
                }}
              >
                Change
              </button>
            )}
          </dd>
        </dl>

        <div className="btn-row">
          {user.role === ROLES.CUSTOMER && (
            <Link to="/booking-history" className="btn btn-primary">
              My Bookings
            </Link>
          )}
          {user.role && user.role !== ROLES.CUSTOMER && (
            <Link to={homeForRole(user.role)} className="btn btn-primary">
              Go to dashboard
            </Link>
          )}
        </div>
        {user.role === ROLES.CUSTOMER && mobile && (
          <p className="muted" style={{ marginTop: 12 }}>
            Tip: book with your mobile number ({mobile}) so your rides show up in My Bookings.
          </p>
        )}
      </div>

      {user.role === ROLES.CUSTOMER && (!mobile || changingMobile) && (
        <MobileForm
          currentMobile={mobile}
          onSaved={(account) => {
            setUser(account);
            setSaved(true);
            setChangingMobile(false);
          }}
          onCancel={changingMobile ? () => setChangingMobile(false) : null}
        />
      )}
    </div>
  );
}

export default ProfilePage;
