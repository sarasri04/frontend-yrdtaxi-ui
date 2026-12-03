import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { downloadInvoicePdf } from "../services/api";
import { isLoggedIn } from "../services/auth";
import { formatMoney } from "../utils/booking";

function PaymentSuccessPage() {
  const location = useLocation();
  const payment = location.state?.payment;
  const booking = location.state?.booking;
  const [error, setError] = useState("");

  if (!payment || !booking) {
    return (
      <div className="empty-state">
        <h2>No payment details</h2>
        <p>Your payments are listed in “My Bookings”.</p>
        <Link to="/booking-history" className="btn btn-primary">
          My Bookings
        </Link>
      </div>
    );
  }

  const loggedIn = isLoggedIn();
  const pending = String(payment.status || payment.paymentStatus || "").toUpperCase() === "PENDING";

  const downloadInvoice = () => downloadInvoicePdf(booking.id).catch((e) => setError(e.message));

  return (
    <div className="page page-narrow">
      <div className="empty-state" style={{ maxWidth: "none", margin: "0 0 20px" }}>
        <div style={{ fontSize: 48 }}>{pending ? "⏳" : "✅"}</div>
        <h2>{pending ? "Payment submitted for verification" : "Payment successful"}</h2>
        <p>
          {pending
            ? "We will confirm your bank transfer shortly and send your booking confirmation on WhatsApp."
            : "Thank you! We will send your driver and car details on WhatsApp."}
        </p>
      </div>

      {error && <p className="notice notice-error">{error}</p>}

      <div className="panel">
        <dl className="detail-list">
          <dt>Booking</dt>
          <dd>#{booking.id}</dd>
          <dt>Amount</dt>
          <dd>{formatMoney(payment.amount)}</dd>
          <dt>Method</dt>
          <dd>{payment.paymentMethod || "-"}</dd>
          <dt>Customer</dt>
          <dd>{booking.customerName}</dd>
          <dt>Trip</dt>
          <dd>
            {booking.pickupLocation} → {booking.dropLocation} · {booking.tripType} · {booking.cabType}
          </dd>
        </dl>

        <div className="btn-row">
          {loggedIn && !pending && (
            <button className="btn btn-primary" onClick={downloadInvoice}>
              🧾 Download invoice
            </button>
          )}
          {loggedIn ? (
            <Link to="/booking-history" className="btn btn-outline">
              My Bookings
            </Link>
          ) : (
            <Link to="/login" className="btn btn-outline">
              Log in to track this booking
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default PaymentSuccessPage;
