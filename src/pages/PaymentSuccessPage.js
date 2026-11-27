import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/pages.css";

function PaymentSuccessPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const payment = location.state?.payment;
  const booking = location.state?.booking;

  if (!payment || !booking) {
    return <h2>No payment details found</h2>;
  }

  const downloadInvoice = () => {
    window.open(
      `http://localhost:8081/api/bookings/${booking.id}/invoice/pdf`,
      "_blank"
    );
  };

  return (
    <div className="payment-page">
      <h2>✅ Payment Successful</h2>

      <div className="fare-summary-card">
        <p><b>Booking ID:</b> {booking.id}</p>
        <p><b>Amount Paid:</b> ₹{payment.amount}</p>
        <p><b>Payment Method:</b> {payment.paymentMethod}</p>
        <p><b>Status:</b> {payment.status}</p>
        <p><b>Customer:</b> {booking.customerName}</p>
        <p><b>Pickup:</b> {booking.pickupLocation}</p>
        <p><b>Drop:</b> {booking.dropLocation}</p>
        <p><b>Trip:</b> {booking.tripType}</p>
        <p><b>Cab:</b> {booking.cabType}</p>


        <button className="confirm-booking-btn" onClick={downloadInvoice}>
          🧾 Download Invoice
        </button>
         <button
  onClick={() =>
    navigate("/booking-history", {
      state: {
        phone: booking.customerPhone,
      },
    })
  }
>
  Go to Booking History
</button>
        
      </div>
    </div>
  );
}

export default PaymentSuccessPage;