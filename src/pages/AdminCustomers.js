import React, { useEffect, useState } from "react";
import "../styles/pages.css";

function AdminCustomers() {
  const [bookings, setBookings] = useState([]);

  const loadBookings = async () => {
    const res = await fetch("http://localhost:8081/api/bookings");
    const data = await res.json();
    setBookings(data);
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const customers = [
    ...new Map(
      bookings.map((b) => [
        b.customerPhone,
        {
          name: b.customerName,
          phone: b.customerPhone,
          email: b.customerEmail,
          totalBookings: bookings.filter(
            (x) => x.customerPhone === b.customerPhone
          ).length,
        },
      ])
    ).values(),
  ];

  return (
    <div className="calculate-page">
      <h2>👥 Admin Customers</h2>

      <table className="booking-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Total Bookings</th>
          </tr>
        </thead>

        <tbody>
          {customers.map((c) => (
            <tr key={c.phone}>
              <td>{c.name}</td>
              <td>{c.phone}</td>
              <td>{c.email}</td>
              <td>{c.totalBookings}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminCustomers;