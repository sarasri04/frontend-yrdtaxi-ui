import React, { useMemo, useState } from "react";
import Modal from "../ui/Modal";
import StatusPill from "../ui/StatusPill";
import {
  assignBooking,
  cancelBooking,
  markConfirmationSent,
  recordPayment,
} from "../../services/adminApi";
import { downloadInvoicePdf } from "../../services/api";
import {
  buildConfirmationMessage,
  carLabel,
  formatDateTime,
  formatMoney,
  isPaid,
  whatsappLink,
} from "../../utils/booking";

const ASSIGNABLE = ["REQUESTED", "DRIVER_ASSIGNED", "ACCEPTED"];
const CANCELLABLE = ["REQUESTED", "DRIVER_ASSIGNED", "ACCEPTED", "DRIVER_REACHED"];

/**
 * Everything the admin does with one booking: see details, assign driver +
 * car, send the WhatsApp confirmation, record a payment, invoice, cancel.
 * Calls onChanged(updatedBooking?) after any change so the list reloads.
 */
function BookingPanel({ booking: b, fleet, onClose, onChanged }) {
  const [driverId, setDriverId] = useState(b.driver?.id ? String(b.driver.id) : "");
  const [vehicleId, setVehicleId] = useState(b.vehicle?.id ? String(b.vehicle.id) : "");
  const [allTypes, setAllTypes] = useState(false);
  const [payMethod, setPayMethod] = useState("CASH");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const drivers = useMemo(() => fleet?.drivers || [], [fleet]);
  const vehicles = useMemo(() => fleet?.vehicles || [], [fleet]);

  // Free drivers, plus the one already on this booking.
  const driverOptions = useMemo(
    () => drivers.filter((d) => d.availability === "AVAILABLE" || d.currentBookingId === b.id),
    [drivers, b.id]
  );

  // Free, active cars of the booked type (or all types), plus the current one.
  const vehicleOptions = useMemo(
    () =>
      vehicles.filter(
        (v) =>
          v.currentBookingId === b.id ||
          (v.availability === "AVAILABLE" && (allTypes || !b.cabType || v.cabType === b.cabType))
      ),
    [vehicles, b.id, b.cabType, allTypes]
  );

  const run = async (action, okText) => {
    setBusy(true);
    setNotice(null);
    try {
      const updated = await action();
      setNotice({ type: "ok", text: okText });
      onChanged(updated && updated.id ? updated : null);
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const saveAssignment = () =>
    run(
      () => assignBooking(b.id, Number(driverId), Number(vehicleId)),
      "Driver and car saved. Now send the confirmation to the customer."
    );

  const confirmationText = buildConfirmationMessage(b);
  const waLink = whatsappLink(b.customerPhone, confirmationText);
  const canConfirm = b.driver && b.vehicle && !["CANCELLED", "COMPLETED", "PAID"].includes(b.status);

  const sendConfirmation = () => {
    window.open(waLink, "_blank", "noopener");
    run(() => markConfirmationSent(b.id), "WhatsApp opened. Press Send in WhatsApp to deliver it.");
  };

  const copyConfirmation = async () => {
    try {
      await navigator.clipboard.writeText(confirmationText);
      setNotice({ type: "ok", text: "Confirmation text copied." });
    } catch {
      setNotice({ type: "error", text: "Could not copy. Select the text and copy it manually." });
    }
  };

  const cancel = () => {
    const paidNote = isPaid(b) ? "\n\nThis booking is PAID — refund the customer separately." : "";
    if (!window.confirm(`Cancel booking #${b.id}?${paidNote}`)) return;
    run(() => cancelBooking(b.id), "Booking cancelled.");
  };

  const markPaid = () => {
    if (!window.confirm(`Record ${formatMoney(b.totalFare)} received by ${payMethod} for booking #${b.id}?`)) return;
    run(() => recordPayment(b.id, b.totalFare, payMethod), "Payment recorded. Booking is now paid.");
  };

  const invoice = () =>
    downloadInvoicePdf(b.id).catch((e) => setNotice({ type: "error", text: e.message }));

  return (
    <Modal title={`Booking #${b.id}`} onClose={onClose} wide>
      {notice && <p className={`notice notice-${notice.type}`}>{notice.text}</p>}

      <div className="btn-row" style={{ marginBottom: 14 }}>
        <StatusPill status={b.status} />
        {isPaid(b) ? <StatusPill label="Paid" tone="green" /> : <StatusPill label="Not paid" tone="grey" />}
        {b.confirmationSentAt ? (
          <StatusPill label={`Confirmed ${formatDateTime(b.confirmationSentAt)}`} tone="green" />
        ) : (
          b.vehicle && ["DRIVER_ASSIGNED", "ACCEPTED"].includes(b.status) && <StatusPill label="Confirmation not sent" tone="orange" />
        )}
      </div>

      <dl className="detail-list">
        <dt>Customer</dt>
        <dd>
          {b.customerName || "-"} · {b.customerPhone || "-"}
          {b.customerEmail && <div className="muted">{b.customerEmail}</div>}
        </dd>
        <dt>Pickup time</dt>
        <dd>{formatDateTime(b.pickupTime || b.pickupDate)}</dd>
        {b.tripType === "ROUND" && (
          <>
            <dt>Return date</dt>
            <dd>{formatDateTime(b.returnDate)}</dd>
          </>
        )}
        <dt>Route</dt>
        <dd>
          {b.pickupLocation} → {b.dropLocation}
          <div className="muted">
            {b.tripType === "ROUND" ? "Round trip" : "One way"} · {b.distance} km{b.bookingTime ? ` · booked ${formatDateTime(b.bookingTime)}` : ""}
          </div>
        </dd>
        <dt>Car type booked</dt>
        <dd>{b.cabType || "-"}</dd>
        <dt>Fare</dt>
        <dd>
          <b>{formatMoney(b.totalFare)}</b>
          <div className="muted">
            Base {formatMoney(b.baseFare)} · Driver bata {formatMoney(b.driverBata)} · Tolls {formatMoney(b.tollFees)}
          </div>
        </dd>
        <dt>Ride OTP</dt>
        <dd>{b.rideOtp || "-"}</dd>
        <dt>Driver / car</dt>
        <dd>
          {b.driver ? `${b.driver.name} · ${b.driver.phone || ""}` : "Not assigned"}
          <div className="muted">{carLabel(b) || "No car assigned"}</div>
        </dd>
      </dl>

      {ASSIGNABLE.includes(b.status) && (
        <div className="panel">
          <h3>{b.driver ? "Change driver / car" : "Assign driver & car"}</h3>
          {!fleet && <p className="muted">Loading drivers and cars…</p>}
          {fleet && (
            <div className="form-grid">
              <label className="field">
                Driver
                <select value={driverId} onChange={(e) => setDriverId(e.target.value)}>
                  <option value="">Choose a driver…</option>
                  {driverOptions.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} · {d.phone}
                      {d.online ? " · 🟢 online" : ""}
                      {d.currentBookingId === b.id ? " (current)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Car {b.cabType && !allTypes ? `(${b.cabType})` : ""}
                <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
                  <option value="">Choose a car…</option>
                  {vehicleOptions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.vehicleNumber} · {v.cabType}
                      {v.brand || v.model ? ` · ${[v.brand, v.model].filter(Boolean).join(" ")}` : ""}
                      {v.currentBookingId === b.id ? " (current)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field field-check">
                <input type="checkbox" checked={allTypes} onChange={(e) => setAllTypes(e.target.checked)} />
                Show all car types
              </label>
              <button
                className="btn btn-primary"
                disabled={busy || !driverId || !vehicleId}
                onClick={saveAssignment}
              >
                Save assignment
              </button>
            </div>
          )}
          {fleet && driverOptions.length === 0 && (
            <p className="muted" style={{ marginTop: 10 }}>
              No free drivers right now. Add drivers in Drivers & Cars, or wait for a trip to finish.
            </p>
          )}
          {fleet && vehicleOptions.length === 0 && (
            <p className="muted" style={{ marginTop: 10 }}>
              No free {allTypes ? "" : `${b.cabType} `}cars. Tick “Show all car types” or add a car.
            </p>
          )}
        </div>
      )}

      {canConfirm && (
        <div className="panel">
          <h3>Booking confirmation for the customer</h3>
          <textarea readOnly rows={9} value={confirmationText} style={{ fontSize: 13 }} />
          <div className="btn-row" style={{ marginTop: 10 }}>
            {waLink ? (
              <button className="btn btn-whatsapp" disabled={busy} onClick={sendConfirmation}>
                💬 {b.confirmationSentAt ? "Send again on WhatsApp" : "Send on WhatsApp"}
              </button>
            ) : (
              <span className="muted">Customer phone number is not valid for WhatsApp.</span>
            )}
            <button className="btn btn-outline" onClick={copyConfirmation}>
              📋 Copy text
            </button>
            {b.customerPhone && (
              <a className="btn btn-outline" href={`tel:${b.customerPhone}`}>
                📞 Call customer
              </a>
            )}
          </div>
        </div>
      )}

      <div className="btn-row">
        {b.status === "COMPLETED" && !isPaid(b) && (
          <>
            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} style={{ width: "auto" }}>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="BANK_TRANSFER">Bank transfer</option>
            </select>
            <button className="btn btn-success" disabled={busy} onClick={markPaid}>
              ✅ Record payment received
            </button>
          </>
        )}
        <button className="btn btn-outline" onClick={invoice}>
          🧾 Invoice PDF
        </button>
        {CANCELLABLE.includes(b.status) && (
          <button className="btn btn-danger" disabled={busy} onClick={cancel}>
            Cancel booking
          </button>
        )}
      </div>
    </Modal>
  );
}

export default BookingPanel;
