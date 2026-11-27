import React, { useState } from "react";
import "../styles/pages.css";

function DriverDashboard() {
  const [driverId, setDriverId] = useState("");
  const [bookings, setBookings] = useState([]);
  const [earnings, setEarnings] = useState(0);
  const [otpMap, setOtpMap] = useState({});
  const [online, setOnline] = useState(false);



  const loadDriverData = async () => {
    try {
      const bookingRes = await fetch(
        `http://localhost:8081/api/drivers/${driverId}/bookings`
      );

      const earningsRes = await fetch(
        `http://localhost:8081/api/drivers/${driverId}/earnings`
      );

      if (!bookingRes.ok || !earningsRes.ok) {
        alert("Driver data not found");
        return;
      }

      setBookings(await bookingRes.json());
      setEarnings(await earningsRes.json());
    } catch (error) {
      console.error(error);
      alert("Backend not connected");
    }
  };

  const acceptRide = async (bookingId) => {
    await fetch(`http://localhost:8081/api/bookings/${bookingId}/driver-accept`, {
      method: "PUT",
    });
    loadDriverData();
  };

  const rejectRide = async (bookingId) => {
    await fetch(`http://localhost:8081/api/bookings/${bookingId}/driver-reject`, {
      method: "PUT",
    });
    loadDriverData();
  };

  const driverReached = async (bookingId) => {
    await fetch(`http://localhost:8081/api/bookings/${bookingId}/driver-reached`, {
      method: "PUT",
    });
    loadDriverData();
  };

  const verifyOtp = async (bookingId) => {
    const otp = otpMap[bookingId];

    if (!otp) {
      alert("Please enter OTP");
      return;
    }

    const res = await fetch(
      `http://localhost:8081/api/bookings/${bookingId}/verify-otp?otp=${otp}`,
      { method: "PUT" }
    );

    if (!res.ok) {
      const error = await res.text();
      alert(error || "Invalid OTP");
      return;
    }

    alert("OTP Verified ✅");
    loadDriverData();
  };

  const startRide = async (bookingId) => {
    const res = await fetch(`http://localhost:8081/api/bookings/${bookingId}/start`, {
      method: "PUT",
    });

    if (!res.ok) {
      const error = await res.text();
      alert(error || "Start ride failed");
      return;
    }

    loadDriverData();
  };

  const completeRide = async (bookingId) => {
    await fetch(`http://localhost:8081/api/bookings/${bookingId}/complete`, {
      method: "PUT",
    });
    loadDriverData();
  };


  const completedTrips = bookings.filter((b) => b.status === "COMPLETED" || b.status === "PAID");


  const toggleOnline = async () => {
  if (!driverId) {
    alert("Please enter Driver ID first.");
    return;
  }

  try {
    const newStatus = !online;

    const res = await fetch(
      `http://localhost:8081/api/drivers/${driverId}/online?status=${newStatus}`,
      {
        method: "PUT",
      }
    );

    if (!res.ok) {
      const error = await res.text();
      alert(error || "Unable to change online status.");
      return;
    }

    setOnline(newStatus);

    alert(
      newStatus
        ? "🟢 Driver is now Online"
        : "🔴 Driver is now Offline"
    );

    loadDriverData();
  } catch (err) {
    console.error(err);
    alert("Backend not connected.");
  }
};

const totalKm = completedTrips.reduce(
  (sum, b) => sum + Number(b.distance || 0),
  0
);

  return (
    <div className="calculate-page">
      <h2>🚕 Driver Dashboard</h2>

      <div className="fare-summary-card">
        <input
          type="text"
          placeholder="Enter Driver ID"
          value={driverId}
          onChange={(e) => setDriverId(e.target.value)}
        />

        <button className="confirm-booking-btn" onClick={loadDriverData}>
          Load Driver Trips
        </button>

        <h3>Today's Earnings: ₹{earnings}</h3>
      </div>

      {bookings.length === 0 ? (
        <p>No trips found.</p>
      ) : (
        bookings.map((b) => (
          <div className="fare-summary-card" key={b.id}>
            <h3>Booking #{b.id}</h3>

            <p><b>Status:</b> {b.status}</p>
            <p><b>OTP Verified:</b> {b.otpVerified ? "YES" : "NO"}</p>
            <p><b>Customer:</b> {b.customerName}</p>
            <p><b>Phone:</b> {b.customerPhone}</p>
            <p><b>Pickup:</b> {b.pickupLocation}</p>
            <p><b>Drop:</b> {b.dropLocation}</p>
            <p><b>Trip:</b> {b.tripType}</p>
            <p><b>Cab:</b> {b.cabType}</p>
            <p><b>Distance:</b> {b.distance} km</p>
            <p><b>Fare:</b> ₹{b.totalFare}</p>
            <p><b>Completed Trips:</b> {completedTrips.length}</p>
            <p><b>Total KM:</b> {totalKm.toFixed(2)} km</p>



            <div className="history-actions">
              <a href={`tel:${b.customerPhone}`} className="invoice-btn">
                📞 Call Customer
              </a>

              <a
                href={`https://wa.me/91${b.customerPhone}?text=${encodeURIComponent(
                  `🚖 YRD TAXI\n\nHi ${b.customerName},\nI am your driver.\n\nBooking ID: ${b.id}\nPickup: ${b.pickupLocation}\nDrop: ${b.dropLocation}\n\nI am on the way. Please share the ride OTP when I reach.`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="rating-btn"
              >
                💬 Message Customer
              </a>

              {b.status === "DRIVER_ASSIGNED" && (
                <>
                  <button
                    className="confirm-booking-btn"
                    onClick={() => acceptRide(b.id)}
                  >
                    ✅ Accept Ride
                  </button>

                  <button
                    className="cancel-btn"
                    onClick={() => rejectRide(b.id)}
                  >
                    ❌ Reject Ride
                  </button>
                </>
              )}

              {b.status === "ACCEPTED" && (
                <button
                  className="confirm-booking-btn"
                  onClick={() => driverReached(b.id)}
                >
                  📍 Driver Reached
                </button>
              )}

              {b.status === "DRIVER_REACHED" && !b.otpVerified && (
                <>
                  <input
                    type="text"
                    placeholder="Enter Ride OTP"
                    value={otpMap[b.id] || ""}
                    onChange={(e) =>
                      setOtpMap({
                        ...otpMap,
                        [b.id]: e.target.value,
                      })
                    }
                  />

                  <button
                    className="confirm-booking-btn"
                    onClick={() => verifyOtp(b.id)}
                  >
                    Verify OTP
                  </button>
                </>
              )}

              {b.status === "DRIVER_REACHED" && b.otpVerified && (
                <button
                  className="confirm-booking-btn"
                  onClick={() => startRide(b.id)}
                >
                  ▶ Start Ride
                </button>
              )}

              {b.status === "STARTED" && (
                <button
                  className="confirm-booking-btn"
                  onClick={() => completeRide(b.id)}
                >
                  ✅ Complete Ride
                </button>
              )}

              <button
              className={online ? "cancel-btn" : "confirm-booking-btn"}
              onClick={toggleOnline}
              >
               {online ? "🔴 Go Offline" : "🟢 Go Online"}
               </button>

            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default DriverDashboard;