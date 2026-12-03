import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/pages.css";
import "../styles/bookingHistory.css";
import { carLabel } from "../utils/booking";
import {
  acceptTrip,
  completeTrip,
  getDriverEarnings,
  getDriverTrips,
  getMyDriver,
  markReached,
  rejectTrip,
  setDriverOnline,
  startTrip,
  verifyTripOtp,
} from "../services/driverApi";
import {
  driverShare,
  formatDateTime,
  formatMoney,
  isActiveTrip,
  statusLabel,
  whatsappNumber,
} from "../utils/driverTrip";

const REFRESH_MS = 15000;
const HISTORY_LIMIT = 20;

function TripCard({ trip, busy, otp, onOtpChange, onAction }) {
  const b = trip;
  const waNumber = whatsappNumber(b.customerPhone);
  const active = isActiveTrip(b);
  const paid = b.paid === true;

  return (
    <div className={`fare-summary-card driver-trip ${active ? "" : "driver-trip-done"}`}>
      <div className="driver-trip-head">
        <h3>Booking #{b.id}</h3>
        <span className={`driver-status driver-status-${String(b.status).toLowerCase()}`}>
          {statusLabel(b.status)}
        </span>
      </div>

      <p><b>Pickup time:</b> {formatDateTime(b.pickupTime || b.pickupDate)}</p>
      {b.tripType === "ROUND" && b.returnDate && (
        <p><b>Return date:</b> {formatDateTime(b.returnDate)}</p>
      )}
      <p><b>Customer:</b> {b.customerName || "-"}</p>
      <p><b>Phone:</b> {b.customerPhone || "-"}</p>
      <p><b>Pickup:</b> {b.pickupLocation}</p>
      <p><b>Drop:</b> {b.dropLocation}</p>
      <p><b>Trip:</b> {b.tripType} · <b>Cab:</b> {b.cabType} · <b>Distance:</b> {b.distance} km</p>
      {b.vehicle && <p><b>Car to take:</b> {carLabel(b)}</p>}
      <p>
        <b>Fare:</b> {formatMoney(b.totalFare)}
        {Number(b.tollFees) > 0 && <> (incl. tolls {formatMoney(b.tollFees)})</>}
        {" · "}<b>Your earning:</b> {formatMoney(driverShare(b))}
      </p>
      {b.status !== "CANCELLED" && (
        <p>
          <b>Payment:</b>{" "}
          {paid ? "✅ Paid online" : `💵 Collect ${formatMoney(b.totalFare)} from customer`}
        </p>
      )}
      {active && b.status !== "DRIVER_ASSIGNED" && (
        <p><b>OTP verified:</b> {b.otpVerified ? "Yes" : "No"}</p>
      )}

      {active && (
        <div className="history-actions">
          {b.customerPhone && (
            <a href={`tel:${b.customerPhone}`} className="invoice-btn">
              📞 Call Customer
            </a>
          )}

          {waNumber && (
            <a
              href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                `🚖 YRD TAXI\n\nHi ${b.customerName || ""},\nI am your driver.\n\nBooking ID: ${b.id}\nPickup: ${b.pickupLocation}\nDrop: ${b.dropLocation}\n\nI am on the way. Please share the ride OTP when I reach.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="rating-btn"
            >
              💬 Message Customer
            </a>
          )}

          {b.status === "DRIVER_ASSIGNED" && (
            <>
              <button
                className="confirm-booking-btn"
                disabled={busy}
                onClick={() => onAction(b.id, "accept")}
              >
                ✅ Accept Ride
              </button>
              <button
                className="cancel-btn"
                disabled={busy}
                onClick={() => onAction(b.id, "reject")}
              >
                ❌ Reject Ride
              </button>
            </>
          )}

          {b.status === "ACCEPTED" && (
            <button
              className="confirm-booking-btn"
              disabled={busy}
              onClick={() => onAction(b.id, "reached")}
            >
              📍 I've Reached Pickup
            </button>
          )}

          {b.status === "DRIVER_REACHED" && !b.otpVerified && (
            <>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                placeholder="4-digit ride OTP"
                value={otp}
                onChange={(e) => onOtpChange(b.id, e.target.value.replace(/\D/g, ""))}
              />
              <button
                className="confirm-booking-btn"
                disabled={busy || otp.length !== 4}
                onClick={() => onAction(b.id, "otp")}
              >
                Verify OTP
              </button>
            </>
          )}

          {b.status === "DRIVER_REACHED" && b.otpVerified && (
            <button
              className="confirm-booking-btn"
              disabled={busy}
              onClick={() => onAction(b.id, "start")}
            >
              ▶ Start Ride
            </button>
          )}

          {b.status === "STARTED" && (
            <button
              className="confirm-booking-btn"
              disabled={busy}
              onClick={() => onAction(b.id, "complete")}
            >
              🏁 Complete Ride
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function DriverDashboard() {
  const [driver, setDriver] = useState(null);
  const [trips, setTrips] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState(null); // { type: "ok" | "error", text }
  const [busyId, setBusyId] = useState(null);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [otpMap, setOtpMap] = useState({});

  // Loads trips + earnings for the given driver (quietly, for auto-refresh).
  const refresh = useCallback(async (driverId) => {
    try {
      const [tripList, summary] = await Promise.all([
        getDriverTrips(driverId),
        getDriverEarnings(driverId),
      ]);
      setTrips(Array.isArray(tripList) ? tripList : []);
      setEarnings(summary);
      setLoadError("");
    } catch (error) {
      setLoadError(error.message);
    }
  }, []);

  // First load: who am I, then my trips.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const me = await getMyDriver();
        if (cancelled) return;
        setDriver(me);
        await refresh(me.id);
      } catch (error) {
        if (!cancelled) setLoadError(error.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refresh]);

  // Auto-refresh so new assignments and cancellations show up.
  useEffect(() => {
    if (!driver) return undefined;
    const timer = setInterval(() => refresh(driver.id), REFRESH_MS);
    return () => clearInterval(timer);
  }, [driver, refresh]);

  const toggleOnline = async () => {
    if (!driver) return;
    setTogglingOnline(true);
    setNotice(null);

    try {
      const updated = await setDriverOnline(driver.id, !driver.online);
      setDriver(updated);
      setNotice({
        type: "ok",
        text: updated.online
          ? "🟢 You are online. New trips can be assigned to you."
          : "🔴 You are offline. No new trips will be assigned.",
      });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setTogglingOnline(false);
    }
  };

  const ACTIONS = {
    accept: { run: acceptTrip, done: "Trip accepted." },
    reject: {
      run: rejectTrip,
      confirm: "Reject this trip? It will be removed from your list.",
      done: "Trip rejected.",
    },
    reached: { run: markReached, done: "Customer notified that you reached." },
    otp: { run: (id) => verifyTripOtp(id, otpMap[id] || ""), done: "OTP verified ✅ You can start the ride." },
    start: { run: startTrip, done: "Ride started." },
    complete: {
      run: completeTrip,
      confirm: "Complete this ride now?",
      done: "Ride completed 🏁",
    },
  };

  const handleAction = async (bookingId, name) => {
    const action = ACTIONS[name];
    if (action.confirm && !window.confirm(action.confirm)) return;

    setBusyId(bookingId);
    setNotice(null);

    try {
      await action.run(bookingId);
      setNotice({ type: "ok", text: `Booking #${bookingId}: ${action.done}` });
    } catch (error) {
      setNotice({ type: "error", text: `Booking #${bookingId}: ${error.message}` });
    } finally {
      setBusyId(null);
      if (driver) refresh(driver.id);
    }
  };

  const activeTrips = trips.filter(isActiveTrip);
  const pastTrips = trips.filter((b) => !isActiveTrip(b)).slice(0, HISTORY_LIMIT);

  const renderTrip = (b) => (
    <TripCard
      key={b.id}
      trip={b}
      busy={busyId === b.id}
      otp={otpMap[b.id] || ""}
      onOtpChange={(id, value) => setOtpMap((m) => ({ ...m, [id]: value }))}
      onAction={handleAction}
    />
  );

  if (loading) {
    return (
      <div className="calculate-page">
        <h2>🚕 Driver Dashboard</h2>
        <p className="driver-empty">Loading…</p>
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="calculate-page">
        <h2>🚕 Driver Dashboard</h2>
        <p className="driver-notice driver-notice-error">{loadError}</p>
      </div>
    );
  }

  return (
    <div className="calculate-page">
      <h2>🚕 Driver Dashboard</h2>

      <div className="fare-summary-card">
        <div className="driver-trip-head">
          <h3>👋 {driver.name || "Driver"}</h3>
          <span className={`driver-status ${driver.online ? "driver-online" : "driver-offline"}`}>
            {driver.online ? "🟢 Online" : "🔴 Offline"}
          </span>
        </div>

        <button
          className={driver.online ? "cancel-btn driver-online-btn" : "confirm-booking-btn"}
          disabled={togglingOnline}
          onClick={toggleOnline}
        >
          {driver.online ? "🔴 Go Offline" : "🟢 Go Online"}
        </button>

        {earnings && (
          <div className="driver-stats">
            <div>
              <span>Today's earnings</span>
              <b>{formatMoney(earnings.todayEarnings)}</b>
            </div>
            <div>
              <span>Trips today</span>
              <b>{earnings.todayTrips}</b>
            </div>
            <div>
              <span>Total earnings</span>
              <b>{formatMoney(earnings.totalEarnings)}</b>
            </div>
            <div>
              <span>Completed trips</span>
              <b>{earnings.completedTrips}</b>
            </div>
            <div>
              <span>Total km</span>
              <b>{Number(earnings.totalKm || 0).toFixed(1)}</b>
            </div>
          </div>
        )}
        <p className="driver-hint">
          Earnings are fares without tolls. <Link to="/driver/earnings">See details →</Link>
        </p>
      </div>

      {notice && (
        <p className={`driver-notice driver-notice-${notice.type}`}>{notice.text}</p>
      )}
      {loadError && <p className="driver-notice driver-notice-error">{loadError}</p>}

      <h3 className="driver-section-title">Active trips ({activeTrips.length})</h3>
      {activeTrips.length === 0 ? (
        <p className="driver-empty">
          {driver.online
            ? "No active trips. New trips will appear here automatically."
            : "No active trips. Go online to receive trips."}
        </p>
      ) : (
        activeTrips.map(renderTrip)
      )}

      {pastTrips.length > 0 && (
        <>
          <h3 className="driver-section-title">Recent trips</h3>
          {pastTrips.map(renderTrip)}
        </>
      )}
    </div>
  );
}

export default DriverDashboard;
