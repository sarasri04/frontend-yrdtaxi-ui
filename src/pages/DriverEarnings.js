import React, { useState } from "react";
import "../styles/pages.css";

function DriverEarnings() {
  const [driverId, setDriverId] = useState("");
  const [bookings, setBookings] = useState([]);
  const [earnings, setEarnings] = useState(0);

  const loadEarnings = async () => {
    const bookingRes = await fetch(
      `http://localhost:8081/api/drivers/${driverId}/bookings`
    );

    const earningsRes = await fetch(
      `http://localhost:8081/api/drivers/${driverId}/earnings`
    );

    setBookings(await bookingRes.json());
    setEarnings(await earningsRes.json());
  };

  const completedTrips = bookings.filter(
    (b) => b.status === "COMPLETED" || b.status === "PAID"
  );

  const totalKm = completedTrips.reduce(
    (sum, b) => sum + Number(b.distance || 0),
    0
  );

  return (
    <div className="calculate-page">
      <h2>💰 Driver Earnings</h2>

      <div className="fare-summary-card">
        <input
          type="text"
          placeholder="Enter Driver ID"
          value={driverId}
          onChange={(e) => setDriverId(e.target.value)}
        />

        <button className="confirm-booking-btn" onClick={loadEarnings}>
          Load Earnings
        </button>

        <h3>Total Earnings: ₹{earnings}</h3>
        <p><b>Completed Trips:</b> {completedTrips.length}</p>
        <p><b>Total KM:</b> {totalKm.toFixed(2)} km</p>
      </div>
    </div>
  );
}

export default DriverEarnings;