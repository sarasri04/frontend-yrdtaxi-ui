import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/pages.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const loginUser = async (e) => {
    e.preventDefault();

    try {
      const res = await axios.post(
        "http://localhost:8081/api/auth/login",
        {
          email,
          password,
        }
      );

      // Save JWT token (if returned)
      if (res.data.token) {
        localStorage.setItem("token", res.data.token);
      }

      // Save role
      localStorage.setItem("role", res.data.role);

      // Save user info
      localStorage.setItem("user", JSON.stringify(res.data));

      alert("Login Successful ✅");

      switch (res.data.role) {
        case "ADMIN":
          navigate("/admin/dashboard");
          break;

        case "DRIVER":
          navigate("/driver/dashboard");
          break;

        default:
          navigate("/");
      }

    } catch (error) {
      console.error(error);

      if (error.response?.data) {
        alert(error.response.data);
      } else {
        alert("Login Failed");
      }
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

<h2>Welcome to YRD TAXI</h2>
        

        <form onSubmit={loginUser}>
          <input
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <br /><br />

          <input
            type="password"
            placeholder="Password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <br /><br />

          <button
            className="confirm-booking-btn"
            type="submit"
          >
            Login
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;