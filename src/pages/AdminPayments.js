import React, { useEffect, useState } from "react";
import "../styles/pages.css";

function AdminPayments() {
  const [bookings, setBookings] = useState([]);

  const loadBookings = async () => {
    const res = await fetch("http://localhost:8081/api/bookings");
    const data = await res.json();
    setBookings(data);
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const paidBookings = bookings.filter((b) => b.paid === true);

  return (
    <div className="calculate-page">
      <h2>💳 Admin Payments</h2>

      <table className="booking-table">
        <thead>
          <tr>
            <th>Booking ID</th>
            <th>Customer</th>
            <th>Phone</th>
            <th>Fare</th>
            <th>Status</th>
            <th>Paid</th>
          </tr>
        </thead>

        <tbody>
          {paidBookings.map((b) => (
            <tr key={b.id}>
              <td>{b.id}</td>
              <td>{b.customerName}</td>
              <td>{b.customerPhone}</td>
              <td>₹{b.totalFare}</td>
              <td>{b.status}</td>
              <td>{b.paid ? "YES" : "NO"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminPayments;