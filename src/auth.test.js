import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import axios from "axios";
import ProtectedRoute from "./components/ProtectedRoute";
import { API_BASE, setupAuthInterceptors } from "./services/auth";

const makeJwt = (payload) =>
  `x.${btoa(JSON.stringify(payload)).replace(/=+$/, "")}.y`;

const login = (role, token = "abc") => {
  localStorage.setItem("role", role);
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify({ role, name: "Test" }));
};

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<p>HOME</p>} />
        <Route path="/login" element={<p>LOGIN</p>} />
        <Route path="/driver/dashboard" element={<p>DRIVER HOME</p>} />
        <Route
          path="/admin/dashboard"
          element={<ProtectedRoute roles={["ADMIN"]}><p>ADMIN PAGE</p></ProtectedRoute>}
        />
        <Route
          path="/profile"
          element={<ProtectedRoute><p>PROFILE</p></ProtectedRoute>}
        />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => localStorage.clear());

describe("ProtectedRoute", () => {
  test("logged-out user is sent to login", () => {
    renderAt("/admin/dashboard");
    expect(screen.getByText("LOGIN")).toBeInTheDocument();
  });

  test("customer cannot open admin page", () => {
    login("CUSTOMER");
    renderAt("/admin/dashboard");
    expect(screen.getByText("HOME")).toBeInTheDocument();
  });

  test("driver is sent to driver dashboard from admin page", () => {
    login("DRIVER");
    renderAt("/admin/dashboard");
    expect(screen.getByText("DRIVER HOME")).toBeInTheDocument();
  });

  test("admin can open admin page", () => {
    login("ADMIN");
    renderAt("/admin/dashboard");
    expect(screen.getByText("ADMIN PAGE")).toBeInTheDocument();
  });

  test("any logged-in role can open profile", () => {
    login("DRIVER");
    renderAt("/profile");
    expect(screen.getByText("PROFILE")).toBeInTheDocument();
  });

  test("expired JWT logs the user out", () => {
    login("ADMIN", makeJwt({ exp: Math.floor(Date.now() / 1000) - 60 }));
    renderAt("/admin/dashboard");
    expect(screen.getByText("LOGIN")).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBeNull();
  });
});

describe("auth interceptors", () => {
  let calls;

  beforeAll(() => {
    calls = [];
    // Plain function, not jest.fn: CRA's resetMocks would wipe the implementation.
    window.fetch = (input, init) => {
      calls.push({ url: input, headers: init?.headers });
      const status = String(input).includes("secure-401") ? 401 : 200;
      return Promise.resolve({ status, ok: status === 200 });
    };
    setupAuthInterceptors();
  });

  beforeEach(() => {
    calls.length = 0;
  });

  test("fetch to API carries bearer token", async () => {
    login("ADMIN", "tok123");
    await fetch(`${API_BASE}/api/bookings`);
    expect(calls[0].headers.get("Authorization")).toBe("Bearer tok123");
  });

  test("fetch to other hosts does not get the token", async () => {
    login("ADMIN", "tok123");
    await fetch("https://checkout.razorpay.com/v1/checkout.js");
    expect(calls[0].headers).toBeUndefined();
  });

  test("401 from API clears the session", async () => {
    login("ADMIN", "tok123");
    await fetch(`${API_BASE}/api/secure-401`);
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("role")).toBeNull();
  });

  test("401 from login endpoint does not clear anything", async () => {
    login("ADMIN", "tok123");
    await fetch(`${API_BASE}/api/auth/login-secure-401`);
    expect(localStorage.getItem("token")).toBe("tok123");
  });

  test("axios requests to API carry bearer token", async () => {
    login("CUSTOMER", "tok456");
    const config = await axios.interceptors.request.handlers[0].fulfilled({
      url: `${API_BASE}/api/bookings`,
      headers: {},
    });
    expect(config.headers.Authorization).toBe("Bearer tok456");
  });
});
