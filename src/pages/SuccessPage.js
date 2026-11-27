import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/pages.css";

function SuccessPage() {

  const location = useLocation();
  const navigate = useNavigate();

  const booking = location.state;

  if (!booking) {
    return <h2>No booking found</h2>;
  }

  return (
    <div className="success-page">

      <h2>🎉 Booking Confirmed!</h2>

      <div className="success-card">
        <p><b>Booking ID:</b> {booking.bookingId}</p>
        <p><b>Pickup:</b> {booking.pickupLocation}</p>
        <p><b>Drop:</b> {booking.dropLocation}</p>
        <p><b>Car:</b> {booking.carType}</p>
        <p><b>Total Fare:</b> ₹ {booking.estimatedFare}</p>
      </div>

      <button onClick={() => navigate("/")}>
        Back to Home
      </button>

    </div>
  );
}

export default SuccessPage;