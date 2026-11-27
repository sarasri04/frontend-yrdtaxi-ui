import React, { useEffect, useState } from "react";
import "../styles/pages.css";

function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [editId, setEditId] = useState(null);

  const [form, setForm] = useState({
    code: "",
    type: "FLAT",
    value: "",
    active: true,
  });

  const loadCoupons = async () => {
    const res = await fetch("http://localhost:8081/api/coupons");
    const data = await res.json();
    setCoupons(data);
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const resetForm = () => {
    setForm({
      code: "",
      type: "FLAT",
      value: "",
      active: true,
    });
    setEditId(null);
  };

  const saveCoupon = async (e) => {
    e.preventDefault();

    const url = editId
      ? `http://localhost:8081/api/coupons/${editId}`
      : "http://localhost:8081/api/coupons";

    const method = editId ? "PUT" : "POST";

    await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(form),
    });

    resetForm();
    loadCoupons();
  };

  const editCoupon = (coupon) => {
    setEditId(coupon.id);
    setForm({
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      active: coupon.active,
    });
  };

  const deleteCoupon = async (id) => {
    await fetch(`http://localhost:8081/api/coupons/${id}`, {
      method: "DELETE",
    });

    loadCoupons();
  };

  return (
    <div className="calculate-page">
      <h2>🎟 Admin Coupons</h2>

      <div className="fare-summary-card">
        <form onSubmit={saveCoupon}>
          <input
            name="code"
            placeholder="Coupon Code"
            value={form.code}
            onChange={handleChange}
            required
          />

          <br /><br />

          <select name="type" value={form.type} onChange={handleChange}>
            <option value="FLAT">Flat Amount</option>
            <option value="PERCENT">Percentage</option>
          </select>

          <br /><br />

          <input
            name="value"
            type="number"
            placeholder="Value"
            value={form.value}
            onChange={handleChange}
            required
          />

          <br /><br />

          <label>
            <input
              type="checkbox"
              name="active"
              checked={form.active}
              onChange={handleChange}
            />
            Active
          </label>

          <br /><br />

          <button className="confirm-booking-btn" type="submit">
            {editId ? "Update Coupon" : "Add Coupon"}
          </button>

          {editId && (
            <button type="button" onClick={resetForm}>
              Cancel Edit
            </button>
          )}
        </form>
      </div>

      <table className="booking-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Code</th>
            <th>Type</th>
            <th>Value</th>
            <th>Active</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {coupons.map((c) => (
            <tr key={c.id}>
              <td>{c.id}</td>
              <td>{c.code}</td>
              <td>{c.type}</td>
              <td>{c.type === "PERCENT" ? `${c.value}%` : `₹${c.value}`}</td>
              <td>{c.active ? "YES" : "NO"}</td>
              <td>
                <button onClick={() => editCoupon(c)}>Edit</button>
                <button onClick={() => deleteCoupon(c.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminCoupons;