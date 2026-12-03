import { API_BASE } from "../services/auth";
import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/pages.css";



function CalculatePage() {
  const location = useLocation();
  const navigate = useNavigate();

  const booking = location.state;

  const [couponCode, setCouponCode] = useState("");
  const [finalTotal, setFinalTotal] = useState(null);
  const [couponApplied, setCouponApplied] = useState(false);

  if (!booking) {
    return (
      <div className="calculate-page">
        <h2>No booking data found</h2>
      </div>
    );
  }

  const pricePerKm = {
    SWIFT: 15,
    DIZRE: 17,
    SUV: 20,
    ERTIGA: 22,
  };

  const calculateDays = () => {
    if (!booking.pickupDate || !booking.returnDate) return 1;

    const d1 = new Date(booking.pickupDate);
    const d2 = new Date(booking.returnDate);

    const diff = Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  };

  const distance = Number(booking.distance || 0);
  const days =
    booking.tripType === "ROUND" && booking.returnDate
      ? calculateDays()
      : 1;

  const rate = pricePerKm[booking.carType] || 14;
  const toll = Number(booking.tollFees || 0);

  const billDistance =
    booking.tripType === "ROUND" ? distance * 2 : distance;

  let baseFare = 1540;
  let driverBata = 0;

  if (booking.tripType === "ROUND" && distance < 109) {
    baseFare = 1540 + 600;
  } else if (billDistance <= 110) {
    baseFare = 1540;
  } else {
    baseFare = 1540 + (billDistance - 110) * rate;
    driverBata = days * 300;
  }

  const total = baseFare + driverBata + toll;
  const payableAmount = finalTotal !== null ? finalTotal : total;

  const pickupDateTime =
    booking.pickupDate && booking.pickupTime
      ? booking.pickupDate + "T" + booking.pickupTime
      : null;

  const applyCoupon = async () => {
    if (!couponCode.trim()) {
      alert("Please enter coupon code");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/coupons/apply?code=${couponCode}&amount=${total}`
      );

      if (!res.ok) {
        alert("Invalid coupon");
        return;
      }

      const discountedAmount = await res.json();

      setFinalTotal(discountedAmount);
      setCouponApplied(true);

      alert("Coupon applied ✅");
    } catch (error) {
      console.error(error);
      alert("Coupon apply failed");
    }
  };

  const confirmBooking = async () => {
    try {
      const finalBooking = {
        pickupLocation: booking.pickupLocation,
        dropLocation: booking.dropLocation,

        customerName: booking.fullname || booking.customerName,
        customerPhone: booking.mobile || booking.customerPhone,
        customerEmail: booking.email || booking.customerEmail,

        tripType: booking.tripType,
        cabType: booking.carType,

        distance: billDistance,
        duration: booking.duration || 0,

        baseFare: baseFare,
        driverBata: driverBata,
        tollFees: toll,
        totalFare: payableAmount,

        paid: false,
        pickupTime: pickupDateTime,
      };

      const res = await axios.post(
        `${API_BASE}/api/bookings`,
        finalBooking
      );

      alert("Booking Confirmed 🚖");

      navigate("/payment", {
        state: {
          booking: res.data,
        },
      });
    } catch (error) {
      console.error(error);
      alert("Backend save failed. Please check backend is running on 8081.");
    }
  };

  return (
    <div className="calculate-page">
      <h2>Fare Summary</h2>

      <div className="fare-summary-card">
        <div className="fare-detail-row">
          <span>Pickup</span>
          <span>{booking.pickupLocation}</span>
        </div>

        <div className="fare-detail-row">
          <span>Drop</span>
          <span>{booking.dropLocation}</span>
        </div>

        <div className="fare-detail-row">
          <span>Distance</span>
          <span>{billDistance.toFixed(2)} km</span>
        </div>

        <div className="fare-detail-row">
          <span>Car Type</span>
          <span>{booking.carType}</span>
        </div>

        <div className="fare-detail-row">
          <span>Trip Type</span>
          <span>{booking.tripType}</span>
        </div>

        {booking.tripType === "ROUND" && booking.returnDate && (
          <>
            <div className="fare-detail-row">
              <span>Return Date</span>
              <span>{booking.returnDate}</span>
            </div>

            <div className="fare-detail-row">
              <span>Days</span>
              <span>{days}</span>
            </div>
          </>
        )}

        <hr />

        <div className="fare-detail-row">
          <span>Base Fare</span>
          <span>₹ {baseFare}</span>
        </div>

        <div className="fare-detail-row">
          <span>Driver Bata</span>
          <span>₹ {driverBata}</span>
        </div>

        <div className="fare-detail-row">
          <span>Toll Fees</span>
          <span>₹ {toll}</span>
        </div>

        <div className="coupon-box">
          <input
            type="text"
            placeholder="Enter Coupon Code"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            disabled={couponApplied}
          />

          <button onClick={applyCoupon} disabled={couponApplied}>
            Apply Coupon
          </button>
        </div>

        {couponApplied && (
          <p className="coupon-success">
            Coupon applied: {couponCode}
          </p>
        )}

        <div className="fare-total">
          💰 Total: ₹ {payableAmount}
        </div>
      </div>

      <button className="confirm-booking-btn" onClick={confirmBooking}>
        Confirm Booking
      </button>
    </div>
  );
}

export default CalculatePage;