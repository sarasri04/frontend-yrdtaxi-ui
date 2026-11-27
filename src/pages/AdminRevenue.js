import React, { useEffect, useState } from "react";
import "../styles/pages.css";

function AdminRevenue() {
  const [totalBookings, setTotalBookings] = useState(0);
  const [completedBookings, setCompletedBookings] = useState(0);
  const [cancelledBookings, setCancelledBookings] = useState(0);
  const [revenue, setRevenue] = useState(0);

  const loadRevenue = async () => {
    const totalRes = await fetch("http://localhost:8081/api/bookings/analytics/total");
    const completedRes = await fetch("http://localhost:8081/api/bookings/analytics/status/COMPLETED");
    const cancelledRes = await fetch("http://localhost:8081/api/bookings/analytics/status/CANCELLED");
    const revenueRes = await fetch("http://localhost:8081/api/bookings/analytics/revenue");

    setTotalBookings(await totalRes.json());
    setCompletedBookings(await completedRes.json());
    setCancelledBookings(await cancelledRes.json());
    setRevenue(await revenueRes.json());
  };

  useEffect(() => {
    loadRevenue();
  }, []);

  return (
    <div className="calculate-page">
      <h2>💰 Admin Revenue Dashboard</h2>

      <div className="fare-summary-card">
        <p><b>Total Bookings:</b> {totalBookings}</p>
        <p><b>Completed Trips:</b> {completedBookings}</p>
        <p><b>Cancelled Trips:</b> {cancelledBookings}</p>
        <h3>Total Revenue: ₹{revenue}</h3>
      </div>
    </div>
  );
}

export default AdminRevenue;