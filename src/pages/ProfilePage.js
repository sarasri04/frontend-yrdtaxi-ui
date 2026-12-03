import React from "react";
import { Link } from "react-router-dom";
import { getUser, homeForRole, ROLES } from "../services/auth";

const ROLE_LABEL = { CUSTOMER: "Customer", DRIVER: "Driver", ADMIN: "Admin" };

function ProfilePage() {
  // "user" is the login response saved by Login.js.
  const user = getUser() || {};
  const initial = (user.name || user.email || "?").trim().charAt(0).toUpperCase();

  return (
    <div className="page page-narrow">
      <div className="page-head">
        <div>
          <h1>My Profile</h1>
          <p>Your account details.</p>
        </div>
      </div>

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
          <dd>{user.mobile || user.phone || "-"}</dd>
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
        {user.role === ROLES.CUSTOMER && (
          <p className="muted" style={{ marginTop: 12 }}>
            Tip: book with this email ({user.email}) so your rides show up in My Bookings.
          </p>
        )}
      </div>
    </div>
  );
}

export default ProfilePage;
