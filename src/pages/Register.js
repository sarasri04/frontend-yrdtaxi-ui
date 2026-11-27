import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/pages.css";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "CUSTOMER",
  });

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const registerUser = async (e) => {
    e.preventDefault();

    try {
      await axios.post("http://localhost:8081/api/auth/register", form);

      alert("Register Successful ✅");
      navigate("/login");
    } catch (error) {
      console.error(error);
      alert(error.response?.data || "Register Failed ❌");
    }
  };

  return (
    <div className="calculate-page">
      <div className="fare-summary-card">

        <img
src="/logo.png"
className="login-logo"
alt="YRD TAXI"
/>

        <h2>YRD TAXI Register</h2>

        <form onSubmit={registerUser}>
          <input
            name="name"
            placeholder="Name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <br /><br />

          <input
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            required
          />

          <br /><br />

          <input
            name="password"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            required
          />

          <br /><br />

          <select name="role" value={form.role} onChange={handleChange}>
            <option value="CUSTOMER">Customer</option>
            <option value="DRIVER">Driver</option>
            <option value="ADMIN">Admin</option>
          </select>

          <br /><br />

          <button className="confirm-booking-btn" type="submit">
            Register
          </button>
        </form>
      </div>
    </div>
  );
}

export default Register;