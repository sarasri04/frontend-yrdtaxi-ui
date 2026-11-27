import React, { useEffect, useState } from "react";
import "../styles/pages.css";

function AdminRoutePricing() {
  const [routes, setRoutes] = useState([]);
  const [form, setForm] = useState({
    fromLocation: "",
    toLocation: "",
    baseFare: 1540,
    pricePerKm: 14,
  });

  const loadRoutes = async () => {
    const res = await fetch("http://localhost:8081/api/routes");
    const data = await res.json();
    setRoutes(data);
  };

  useEffect(() => {
    loadRoutes();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const addRoute = async (e) => {
    e.preventDefault();

    await fetch("http://localhost:8081/api/routes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(form),
    });

    setForm({
      fromLocation: "",
      toLocation: "",
      baseFare: 1540,
      pricePerKm: 14,
    });

    loadRoutes();
  };

  const deleteRoute = async (id) => {
    await fetch(`http://localhost:8081/api/routes/${id}`, {
      method: "DELETE",
    });

    loadRoutes();
  };

  return (
    <div className="calculate-page">
      <h2>🛣 Admin Route Pricing</h2>

      <div className="fare-summary-card">
        <form onSubmit={addRoute}>
          <input
            name="fromLocation"
            placeholder="From Location"
            value={form.fromLocation}
            onChange={handleChange}
            required
          />

          <br /><br />

          <input
            name="toLocation"
            placeholder="To Location"
            value={form.toLocation}
            onChange={handleChange}
            required
          />

          <br /><br />

          <input
            name="baseFare"
            type="number"
            placeholder="Base Fare"
            value={form.baseFare}
            onChange={handleChange}
            required
          />

          <br /><br />

          <input
            name="pricePerKm"
            type="number"
            placeholder="Price Per KM"
            value={form.pricePerKm}
            onChange={handleChange}
            required
          />

          <br /><br />

          <button className="confirm-booking-btn" type="submit">
            Add Route
          </button>
        </form>
      </div>

      <table className="booking-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>From</th>
            <th>To</th>
            <th>Base Fare</th>
            <th>Price/KM</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {routes.map((r) => (
            <tr key={r.id}>
              <td>{r.id}</td>
              <td>{r.fromLocation}</td>
              <td>{r.toLocation}</td>
              <td>₹{r.baseFare}</td>
              <td>₹{r.pricePerKm}</td>
              <td>
                <button onClick={() => deleteRoute(r.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminRoutePricing;