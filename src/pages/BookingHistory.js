import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/bookingHistory.css";
import WhatsAppTrackingButton from "../components/WhatsAppTrackingButton";

function BookingHistory() {
  const [phone, setPhone] = useState("");
  const [bookings, setBookings] = useState([]);
  const navigate = useNavigate();

  const searchBookings = async () => {
    try {
      const res = await fetch(
        `http://localhost:8081/api/bookings/customer/phone/${phone}`
      );

      if (!res.ok) {
        alert("Booking search failed");
        return;
      }

      const data = await res.json();
      setBookings(data);
    } catch (error) {
      console.error(error);
      alert("Backend not connected");
    }
  };

  useEffect(() => {
    if (!phone) return;

    const interval = setInterval(() => {
      searchBookings();
    }, 10000);

    return () => clearInterval(interval);
  }, [phone]);

  const getStatusText = (status) => {
    switch (status) {
      case "REQUESTED":
        return "📝 Booking Requested";
      case "DRIVER_ASSIGNED":
        return "🚖 Driver Assigned";
      case "ACCEPTED":
        return "✅ Driver Accepted";
      case "DRIVER_REACHED":
        return "📍 Driver Reached Pickup";
      case "STARTED":
        return "▶ Ride Started";
      case "ONGOING":
        return "📍 Ride In Progress";
      case "COMPLETED":
        return "🏁 Ride Completed";
      case "PAID":
        return "💳 Payment Completed";
      case "CANCELLED":
        return "❌ Ride Cancelled";
      default:
        return status || "REQUESTED";
    }
  };

  const downloadInvoice = (id) => {
    window.open(
      `http://localhost:8081/api/bookings/${id}/invoice/pdf`,
      "_blank"
    );
  };

  const cancelBooking = async (id) => {
    try {
      const res = await fetch(`http://localhost:8081/api/bookings/${id}/cancel`, {
        method: "PUT",
      });

      if (!res.ok) {
        const error = await res.text();
        alert(error || "Cancel failed");
        return;
      }

      alert("Booking cancelled");
      searchBookings();
    } catch (error) {
      console.error(error);
      alert("Backend not connected");
    }
  };

  const goToPayment = (booking) => {
    navigate("/payment", {
      state: {
        booking,
      },
    });
  };

  return (
    <div className="booking-history">
      <h2>🚖 Booking History</h2>

      <input
        type="text"
        placeholder="Enter mobile number"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        className="history-search"
      />

      <button className="clear-btn" onClick={searchBookings}>
        Search Booking
      </button>

      {bookings.length === 0 ? (
        <p>No bookings found.</p>
      ) : (
        bookings.map((b) => (
          <div
            className={
              b.status === "CANCELLED"
                ? "history-card cancelled"
                : "history-card"
            }
            key={b.id}
          >
            <h3>Booking #{b.id}</h3>

            <p>
              <b>Status:</b> {getStatusText(b.status)}
            </p>

            <div className="ride-progress">
              <span
                className={
                  [
                    "REQUESTED",
                    "DRIVER_ASSIGNED",
                    "ACCEPTED",
                    "DRIVER_REACHED",
                    "STARTED",
                    "ONGOING",
                    "COMPLETED",
                    "PAID",
                  ].includes(b.status)
                    ? "done"
                    : ""
                }
              >
                📝
              </span>

              <span
                className={
                  [
                    "DRIVER_ASSIGNED",
                    "ACCEPTED",
                    "DRIVER_REACHED",
                    "STARTED",
                    "ONGOING",
                    "COMPLETED",
                    "PAID",
                  ].includes(b.status)
                    ? "done"
                    : ""
                }
              >
                🚖
              </span>

              <span
                className={
                  [
                    "DRIVER_REACHED",
                    "STARTED",
                    "ONGOING",
                    "COMPLETED",
                    "PAID",
                  ].includes(b.status)
                    ? "done"
                    : ""
                }
              >
                📍
              </span>

              <span
                className={
                  ["STARTED", "ONGOING", "COMPLETED", "PAID"].includes(
                    b.status
                  )
                    ? "done"
                    : ""
                }
              >
                ▶
              </span>

              <span
                className={
                  ["COMPLETED", "PAID"].includes(b.status) ? "done" : ""
                }
              >
                🏁
              </span>

              <span className={b.status === "PAID" ? "done" : ""}>💳</span>
            </div>

            <div className="ride-progress-labels">
              <span>Booked</span>
              <span>Driver</span>
              <span>Reached</span>
              <span>Started</span>
              <span>Completed</span>
              <span>Paid</span>
            </div>

            <p>
              <b>Ride OTP:</b> {b.rideOtp || "Not generated"}
            </p>

            {b.status !== "COMPLETED" &&
              b.status !== "PAID" &&
              b.status !== "CANCELLED" && (
                <p className="eta-text">
                  🚖 Driver will arrive in approximately{" "}
                  <b>{b.etaMinutes || 15}</b> minutes.
                </p>
              )}

            <p>
              <b>Name:</b> {b.customerName}
            </p>
            <p>
              <b>Mobile:</b> {b.customerPhone}
            </p>
            <p>
              <b>Email:</b> {b.customerEmail}
            </p>
            <p>
              <b>Pickup:</b> {b.pickupLocation}
            </p>
            <p>
              <b>Drop:</b> {b.dropLocation}
            </p>
            <p>
              <b>Trip:</b> {b.tripType}
            </p>
            <p>
              <b>Car:</b> {b.cabType}
            </p>
            <p>
              <b>Distance:</b> {b.distance} km
            </p>
            <p>
              <b>Base Fare:</b> ₹{b.baseFare}
            </p>
            <p>
              <b>Total Fare:</b> ₹{b.totalFare}
            </p>
            <p>
              <b>Paid:</b> {b.paid ? "YES" : "NO"}
            </p>

            {b.driver && (
              <>
                <p>
                  <b>Driver:</b> {b.driver.name}
                </p>
                <p>
                  <b>Driver Phone:</b> {b.driver.phone}
                </p>

                <div className="history-actions">
                  <a href={`tel:${b.driver.phone}`} className="invoice-btn">
                    📞 Call Driver
                  </a>

                  <a
                    href={`https://wa.me/91${b.driver.phone}?text=${encodeURIComponent(
                      `Hi ${b.driver.name}, I have booked YRD TAXI.\nBooking ID: ${b.id}\nPickup: ${b.pickupLocation}\nDrop: ${b.dropLocation}\nPlease let me know when you arrive.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rating-btn"
                  >
                    💬 Message Driver
                  </a>

                  <WhatsAppTrackingButton
                    driverPhone={b.driver.phone}
                    driverName={b.driver.name}
                    bookingId={b.id}
                    pickup={b.pickupLocation}
                    drop={b.dropLocation}
                  />
                </div>
              </>
            )}

            <div className="history-actions">
              {b.status === "COMPLETED" && !b.paid && (
                <button
                  className="confirm-booking-btn"
                  onClick={() => goToPayment(b)}
                >
                  💳 Pay Now
                </button>
              )}

              {b.paid && (
                <>
                  <button
                    className="invoice-btn"
                    onClick={() => downloadInvoice(b.id)}
                  >
                    🧾 Download Invoice
                  </button>

                  {!b.rated && (
                    <Link
                      to="/rating"
                      state={{ booking: b }}
                      className="rating-btn"
                    >
                      ⭐ Rate Ride
                    </Link>
                  )}

                  {b.rated && <span className="rating-done">✅ Rated</span>}
                </>
              )}

              {(b.status === "DRIVER_ASSIGNED" ||
                b.status === "ACCEPTED") && (
                <button
                  className="cancel-btn"
                  onClick={() => cancelBooking(b.id)}
                >
                  ❌ Cancel Booking
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default BookingHistory;