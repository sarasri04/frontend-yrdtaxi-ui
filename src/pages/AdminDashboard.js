import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/adminDashboard.css";

function AdminDashboard() {
  const [totalBookings, setTotalBookings] = useState(0);
  const [completedBookings, setCompletedBookings] = useState(0);
  const [cancelledBookings, setCancelledBookings] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);

  const loadDashboard = async () => {
    try {
      const totalRes = await fetch("http://localhost:8081/api/bookings/analytics/total");
      const completedRes = await fetch("http://localhost:8081/api/bookings/analytics/status/COMPLETED");
      const cancelledRes = await fetch("http://localhost:8081/api/bookings/analytics/status/CANCELLED");
      const revenueRes = await fetch("http://localhost:8081/api/bookings/analytics/revenue");

      setTotalBookings(await totalRes.json());
      setCompletedBookings(await completedRes.json());
      setCancelledBookings(await cancelledRes.json());
      setTotalRevenue(await revenueRes.json());
    } catch (error) {
      console.error(error);
      alert("Backend not connected");
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <div className="admin-dashboard">
      <h2>👨‍💼 YRD TAXI Admin Dashboard</h2>

      <div className="admin-stats">
        <div className="stat-card">
          <h4>Total Bookings</h4>
          <p>{totalBookings}</p>
        </div>

        <div className="stat-card">
          <h4>Completed</h4>
          <p>{completedBookings}</p>
        </div>

        <div className="stat-card">
          <h4>Cancelled</h4>
          <p>{cancelledBookings}</p>
        </div>

        <div className="stat-card">
          <h4>Total Revenue</h4>
          <p>₹{totalRevenue}</p>
        </div>
      </div>

      <div className="admin-menu">
        <Link to="/admin/bookings" className="admin-card">🚖 Bookings</Link>
        <Link to="/admin/drivers" className="admin-card">👨‍✈️ Drivers</Link>
        <Link to="/admin/revenue" className="admin-card">💰 Revenue</Link>
        <Link to="/admin/routes" className="admin-card">🛣 Route Pricing</Link>
        <Link to="/admin/customers" className="admin-card">👥 Customers</Link>
        <Link to="/admin/payments" className="admin-card">💳 Payments</Link>
        <Link to="/admin/coupons" className="admin-card"> 🎟 Coupons </Link>

      </div>
    </div>
  );
}

export default AdminDashboard;