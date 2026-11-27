import React, { useEffect, useState } from "react";

function AdminBookings() {
  const [bookings, setBookings] = useState([]);

  const loadBookings = async () => {
    try {
      const res = await fetch("http://localhost:8081/api/bookings");

      if (!res.ok) {
        alert("Failed to load bookings");
        return;
      }

      const data = await res.json();
      setBookings(data);
    } catch (error) {
      console.error(error);
      alert("Backend not connected");
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  return (
    <div className="calculate-page">
      <h2>🚖 Admin - All Bookings</h2>

      <table className="booking-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Customer</th>
            <th>Pickup</th>
            <th>Drop</th>
            <th>Driver</th>
            <th>Status</th>
            <th>Fare</th>
            <th>Paid</th>
          </tr>
        </thead>

        <tbody>
          {bookings.map((b) => (
            <tr key={b.id}>
              <td>{b.id}</td>
              <td>{b.customerName}</td>
              <td>{b.pickupLocation}</td>
              <td>{b.dropLocation}</td>
              <td>{b.driver ? b.driver.name : "Not Assigned"}</td>
              <td>{b.status}</td>
              <td>₹{b.totalFare}</td>
              <td>{b.paid ? "YES" : "NO"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminBookings;