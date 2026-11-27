import React from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../styles/pages.css";

function PaymentComponent({ amount, booking, total, dateTime }) {

  const navigate = useNavigate();

  const generateBookingId = () => {
    return "YRD" + Date.now();
  };

  const handlePayment = async () => {
    try {
      const bookingId = generateBookingId();

      const options = {
        key: "rzp_test_xxxxxxxx", // 🔴 replace with your key
        amount: total * 100,
        currency: "INR",
        name: "YRD Taxi",
        description: "Taxi Ride Payment",

        handler: async function (response) {

          const finalBooking = {
            ...booking,
            bookingId: bookingId,
            paymentId: response.razorpay_payment_id,
            pickupTime: dateTime,
            estimatedFare: total
          };

          // ✅ Save booking after payment
          await axios.post("http://localhost:8081/api/bookings", finalBooking);

          // ✅ Go to success page
          navigate("/success", { state: finalBooking });
        },

        prefill: {
          name: booking.fullname,
          email: booking.email,
          contact: booking.mobile
        },

        theme: {
          color: "#f97316"
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (error) {
      console.error(error);
      alert("Payment Failed ❌");
    }
  };

  return (
    <button className="payment-btn" onClick={handlePayment}>
      💳 Pay ₹{total}
    </button>
  );
}

export default PaymentComponent;
