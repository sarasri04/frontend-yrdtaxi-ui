import React from "react";

function ProfilePage() {
  const customer = JSON.parse(
    localStorage.getItem("customer")
  );

  return (
    <div className="profile-page">

      <h2>👤 My Profile</h2>

      <p>
        <strong>Name:</strong> {customer?.name}
      </p>

      <p>
        <strong>Mobile:</strong> {customer?.mobile}
      </p>

      <p>
        <strong>Email:</strong> {customer?.email}
      </p>

    </div>
  );
}

export default ProfilePage;