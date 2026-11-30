import React from "react";
import { Routes, Route } from "react-router-dom";

/* MAIN PAGES */
import Home from "./pages/Home";
import About from "./pages/About";
import CalculatePage from "./pages/CalculatePage";
import Contact from "./pages/Contact";
import SuccessPage from "./pages/SuccessPage";
import BookingHistory from "./pages/BookingHistory";
import ProfilePage from "./pages/ProfilePage";
import InvoicePage from "./pages/InvoicePage";
import RatingPage from "./pages/RatingPage";
import AdminDashboard from "./pages/AdminDashboard";
import AdminDrivers from "./pages/AdminDrivers";
import PaymentPage from "./pages/PaymentPage";
import PaymentSuccessPage from "./pages/PaymentSuccessPage";
import DriverDashboard from "./pages/DriverDashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminBookings from "./pages/AdminBookings";
import AdminRevenue from "./pages/AdminRevenue";
import AdminRoutePricing from "./pages/AdminRoutePricing";
import AdminCustomers from "./pages/AdminCustomers";
import AdminPayments from "./pages/AdminPayments";
import AdminCoupons from "./pages/AdminCoupons";
import DriverEarnings from "./pages/DriverEarnings";
import ProtectedRoute from "./components/ProtectedRoute";
import { ROLES } from "./services/auth";

const ADMIN_ONLY = [ROLES.ADMIN];
const DRIVER_ONLY = [ROLES.DRIVER];
const CUSTOMER_OR_ADMIN = [ROLES.CUSTOMER, ROLES.ADMIN];

const adminOnly = (page) => (
  <ProtectedRoute roles={ADMIN_ONLY}>{page}</ProtectedRoute>
);

const driverOnly = (page) => (
  <ProtectedRoute roles={DRIVER_ONLY}>{page}</ProtectedRoute>
);

function RoutesPage() {
  return (
    <Routes>

      {/* PUBLIC (guest booking + payment flow stays open) */}
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/calculate" element={<CalculatePage />} />
      <Route path="/success" element={<SuccessPage />} />
      <Route path="/payment" element={<PaymentPage />} />
      <Route path="/payment-success" element={<PaymentSuccessPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* LOGGED-IN USERS */}
      <Route
        path="/profile"
        element={<ProtectedRoute><ProfilePage /></ProtectedRoute>}
      />

      {/* CUSTOMER */}
      <Route
        path="/booking-history"
        element={<ProtectedRoute roles={CUSTOMER_OR_ADMIN}><BookingHistory /></ProtectedRoute>}
      />
      <Route
        path="/invoice"
        element={<ProtectedRoute roles={CUSTOMER_OR_ADMIN}><InvoicePage /></ProtectedRoute>}
      />
      <Route
        path="/rating"
        element={<ProtectedRoute roles={CUSTOMER_OR_ADMIN}><RatingPage /></ProtectedRoute>}
      />

      {/* DRIVER */}
      <Route path="/driver/dashboard" element={driverOnly(<DriverDashboard />)} />
      <Route path="/driver/earnings" element={driverOnly(<DriverEarnings />)} />

      {/* ADMIN */}
      <Route path="/admin/dashboard" element={adminOnly(<AdminDashboard />)} />
      <Route path="/admin/drivers" element={adminOnly(<AdminDrivers />)} />
      <Route path="/admin/bookings" element={adminOnly(<AdminBookings />)} />
      <Route path="/admin/revenue" element={adminOnly(<AdminRevenue />)} />
      <Route path="/admin/routes" element={adminOnly(<AdminRoutePricing />)} />
      <Route path="/admin/customers" element={adminOnly(<AdminCustomers />)} />
      <Route path="/admin/payments" element={adminOnly(<AdminPayments />)} />
      <Route path="/admin/coupons" element={adminOnly(<AdminCoupons />)} />


      {/* 404 */}
      <Route path="*" element={<h2>Page Not Found</h2>} />


    </Routes>
  );
}

export default RoutesPage;