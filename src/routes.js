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



function RoutesPage() {
  return (
    <Routes>

      {/* PUBLIC */}
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      
      <Route path="/contact" element={<Contact />} />
      
       <Route path="/calculate" element={<CalculatePage />} />
       <Route path="/success" element={<SuccessPage />} />

       

      {/* CUSTOMER */}
      
  
      


      {/* ADMIN */}
      
      <Route path="/booking-history" element={<BookingHistory />} />
      <Route path="/profile"element={<ProfilePage />}/>
      <Route path="/invoice" element={<InvoicePage />} />
      <Route path="/rating" element={<RatingPage />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="/admin/drivers" element={<AdminDrivers />} />
      <Route path="/payment" element={<PaymentPage />} />
      <Route path="/payment-success" element={<PaymentSuccessPage />} /> 
      <Route path="/driver/dashboard" element={<DriverDashboard />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/admin/bookings" element={<AdminBookings />} />
      <Route path="/admin/revenue" element={<AdminRevenue />} />
      <Route path="/admin/routes" element={<AdminRoutePricing />} />
      <Route path="/admin/customers" element={<AdminCustomers />} />
      <Route path="/admin/payments" element={<AdminPayments />} /> 
      <Route path="/admin/coupons" element={<AdminCoupons />} />
      <Route path="/driver/earnings" element={<DriverEarnings />} />


      {/* 404 */}
      <Route path="*" element={<h2>Page Not Found</h2>} />


    </Routes>
  );
}

export default RoutesPage;