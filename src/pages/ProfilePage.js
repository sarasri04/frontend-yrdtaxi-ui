import React from "react";
import { getUser } from "../services/auth";

function ProfilePage() {
  // "user" is the login response saved by Login.js.
  const customer = getUser();

  return (
    <div className="profile-page">

      <h2>👤 My Profile</h2>

      <p>
        <strong>Name:</strong> {customer?.name}
      </p>

      <p>
        <strong>Mobile:</strong> {customer?.mobile || customer?.phone || "-"}
      </p>

      <p>
        <strong>Email:</strong> {customer?.email}
      </p>

      <p>
        <strong>Role:</strong> {customer?.role}
      </p>

    </div>
  );
}

export default ProfilePage;