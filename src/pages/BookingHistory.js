import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import StatusPill from "../components/ui/StatusPill";
import { apiGet, apiPut, downloadInvoicePdf } from "../services/api";
import { getUser } from "../services/auth";
import {
  carLabel,
  formatDateTime,
  formatMoney,
  isActiveTripStatus,
  isPaid,
  whatsappLink,
} from "../utils/booking";

const REFRESH_MS = 15000;

const STEPS = [
  { key: "booked", label: "Booked", done: () => true },
  { key: "driver", label: "Driver", done: (b) => !!b.driver && b.status !== "REQUESTED" },
  { key: "reached", label: "At pickup", done: (b) => ["DRIVER_REACHED", "STARTED", "COMPLETED", "PAID"].includes(b.status) },
  { key: "started", label: "On trip", done: (b) => ["STARTED", "COMPLETED", "PAID"].includes(b.status) },
  { key: "completed", label: "Completed", done: (b) => ["COMPLETED", "PAID"].includes(b.status) },
  { key: "paid", label: "Paid", done: (b) => isPaid(b) || b.status === "PAID" },
];

const CUSTOMER_STATUS = {
  REQUESTED: "We are assigning a driver and car",
  DRIVER_ASSIGNED: "Driver assigned",
  ACCEPTED: "Driver confirmed — on the way at pickup time",
  DRIVER_REACHED: "Driver has reached the pickup point",
  STARTED: "Your ride is in progress",
  COMPLETED: "Ride completed",
  PAID: "Ride completed and paid",
  CANCELLED: "Cancelled",
};

const CANCELLABLE = ["REQUESTED", "DRIVER_ASSIGNED", "ACCEPTED"];

function TripCard({ b, onCancel, onPay, onInvoice, busy }) {
  const active = isActiveTripStatus(b.status) || b.status === "REQUESTED";
  const cancelled = b.status === "CANCELLED";
  const driverWa = b.driver
    ? whatsappLink(
        b.driver.phone,
        `Hi ${b.driver.name}, I have booked YRD TAXI.\nBooking ID: ${b.id}\nPickup: ${b.pickupLocation}\nDrop: ${b.dropLocation}`
      )
    : "";

  return (
    <div className="panel trip-card">
      <div className="panel-head">
        <div>
          <h3>
            Booking #{b.id} · {b.pickupLocation} → {b.dropLocation}
          </h3>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {CUSTOMER_STATUS[b.status] || b.status}
          </p>
        </div>
        <StatusPill status={b.status} />
      </div>

      {!cancelled && (
        <ol className="progress-steps">
          {STEPS.map((s) => (
            <li key={s.key} className={s.done(b) ? "done" : ""}>
              {s.label}
            </li>
          ))}
        </ol>
      )}

      <dl className="detail-list">
        <dt>Pickup time</dt>
        <dd>{formatDateTime(b.pickupTime || b.pickupDate)}</dd>
        {b.tripType === "ROUND" && (
          <>
            <dt>Return date</dt>
            <dd>{formatDateTime(b.returnDate)}</dd>
          </>
        )}
        <dt>Trip</dt>
        <dd>
          {b.tripType === "ROUND" ? "Round trip" : "One way"} · {b.cabType} · {b.distance} km
        </dd>
        {b.vehicle && (
          <>
            <dt>Your car</dt>
            <dd>
              <b>{carLabel(b)}</b>
            </dd>
          </>
        )}
        {b.driver && (
          <>
            <dt>Driver</dt>
            <dd>
              {b.driver.name} · {b.driver.phone}
            </dd>
          </>
        )}
        {active && b.rideOtp && (
          <>
            <dt>Ride OTP</dt>
            <dd>
              <b className="otp">{b.rideOtp}</b>{" "}
              <span className="muted">Tell this to the driver at pickup</span>
            </dd>
          </>
        )}
        <dt>Fare</dt>
        <dd>
          <b>{formatMoney(b.totalFare)}</b>{" "}
          {isPaid(b) ? <StatusPill label="Paid" tone="green" /> : <StatusPill label="Not paid" tone="grey" />}
        </dd>
      </dl>

      <div className="btn-row">
        {b.driver && active && (
          <>
            <a className="btn btn-outline" href={`tel:${b.driver.phone}`}>
              📞 Call driver
            </a>
            {driverWa && (
              <a className="btn btn-whatsapp" href={driverWa} target="_blank" rel="noreferrer">
                💬 WhatsApp driver
              </a>
            )}
          </>
        )}

        {!isPaid(b) && !cancelled && (b.status === "COMPLETED" || active) && (
          <button className="btn btn-primary" onClick={() => onPay(b)}>
            💳 Pay {formatMoney(b.totalFare)}
          </button>
        )}

        {isPaid(b) && (
          <button className="btn btn-outline" onClick={() => onInvoice(b)}>
            🧾 Download invoice
          </button>
        )}

        {(b.status === "COMPLETED" || b.status === "PAID") && !b.rated && (
          <Link to="/rating" state={{ booking: b }} className="btn btn-outline">
            ⭐ Rate your ride
          </Link>
        )}
        {b.rated && <StatusPill label="Rated ✓" tone="green" />}

        {CANCELLABLE.includes(b.status) && !isPaid(b) && (
          <button className="btn btn-danger" disabled={busy} onClick={() => onCancel(b)}>
            Cancel booking
          </button>
        )}
      </div>
    </div>
  );
}

function BookingHistory() {
  const navigate = useNavigate();
  const user = getUser();
  const email = user?.email || "";

  const [bookings, setBookings] = useState([]);
  const [phone, setPhone] = useState("");
  const [phoneResults, setPhoneResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    if (!email) {
      setLoading(false);
      return;
    }
    try {
      const list = await apiGet(
        `/bookings/customer/email/${encodeURIComponent(email)}`,
        "Could not load your bookings."
      );
      setBookings((Array.isArray(list) ? list : []).sort((a, b) => b.id - a.id));
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setLoading(false);
    }
  }, [email]);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const searchByPhone = async (e) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setNotice({ type: "error", text: "Enter the 10-digit mobile number used for the booking." });
      return;
    }
    setNotice(null);
    try {
      const list = await apiGet(
        `/bookings/customer/phone/${encodeURIComponent(digits.slice(-10))}`,
        "Could not search bookings."
      );
      const ids = new Set(bookings.map((b) => b.id));
      setPhoneResults((Array.isArray(list) ? list : []).filter((b) => !ids.has(b.id)).sort((a, b) => b.id - a.id));
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  };

  const cancel = async (b) => {
    if (!window.confirm(`Cancel booking #${b.id}?`)) return;
    setBusyId(b.id);
    try {
      await apiPut(`/bookings/${b.id}/cancel`, null, "Could not cancel the booking.");
      setNotice({ type: "ok", text: `Booking #${b.id} cancelled.` });
      load();
      setPhoneResults(null);
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  const pay = (b) => navigate("/payment", { state: { booking: b } });

  const invoice = (b) =>
    downloadInvoicePdf(b.id).catch((e) => setNotice({ type: "error", text: e.message }));

  const current = bookings.filter((b) => b.status === "REQUESTED" || isActiveTripStatus(b.status));
  const past = bookings.filter((b) => !current.includes(b));

  const renderCards = (list) =>
    list.map((b) => (
      <TripCard key={b.id} b={b} busy={busyId === b.id} onCancel={cancel} onPay={pay} onInvoice={invoice} />
    ));

  return (
    <div className="page page-narrow">
      <div className="page-head">
        <div>
          <h1>My Bookings</h1>
          <p>Bookings made with {email || "your account email"}. Updates automatically.</p>
        </div>
        <Link to="/" className="btn btn-primary">
          + Book a ride
        </Link>
      </div>

      {notice && <p className={`notice notice-${notice.type}`}>{notice.text}</p>}

      {loading ? (
        <p className="empty">Loading your bookings…</p>
      ) : bookings.length === 0 ? (
        <div className="empty-state">
          <h2>No bookings yet</h2>
          <p>Book a ride with the same email as your account and it will appear here.</p>
          <Link to="/" className="btn btn-primary">
            Book a ride
          </Link>
        </div>
      ) : (
        <>
          {current.length > 0 && (
            <>
              <h3 className="section-title">Upcoming & active</h3>
              {renderCards(current)}
            </>
          )}
          {past.length > 0 && (
            <>
              <h3 className="section-title">Past bookings</h3>
              {renderCards(past)}
            </>
          )}
        </>
      )}

      <div className="panel">
        <h3>Booked with a different email?</h3>
        <form className="toolbar" style={{ marginBottom: 0 }} onSubmit={searchByPhone}>
          <input
            type="tel"
            inputMode="tel"
            placeholder="Mobile number used for the booking"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <button className="btn btn-secondary">Find bookings</button>
        </form>
        {phoneResults && phoneResults.length === 0 && (
          <p className="muted" style={{ marginTop: 10 }}>No other bookings found for this number.</p>
        )}
      </div>
      {phoneResults && phoneResults.length > 0 && renderCards(phoneResults)}
    </div>
  );
}

export default BookingHistory;
