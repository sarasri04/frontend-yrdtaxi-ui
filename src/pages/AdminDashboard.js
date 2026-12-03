import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../components/admin/AdminLayout";
import StatusPill from "../components/ui/StatusPill";
import { getAllBookings, getSummary } from "../services/adminApi";
import { formatDateTime, formatMoney } from "../utils/booking";

const REFRESH_MS = 30000;

function Stat({ label, value, note, to, tone }) {
  const body = (
    <>
      <span>{label}</span>
      <b style={tone ? { color: tone } : undefined}>{value}</b>
      {note && <small>{note}</small>}
    </>
  );
  return to ? (
    <Link to={to} className="stat">
      {body}
    </Link>
  ) : (
    <div className="stat">{body}</div>
  );
}

function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [attention, setAttention] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [s, bookings] = await Promise.all([getSummary(), getAllBookings()]);
      setSummary(s);
      setAttention(
        (Array.isArray(bookings) ? bookings : [])
          .filter(
            (b) =>
              b.status === "REQUESTED" ||
              (["DRIVER_ASSIGNED", "ACCEPTED"].includes(b.status) &&
                (!b.vehicle || !b.confirmationSentAt))
          )
          .sort((a, b) => b.id - a.id)
          .slice(0, 8)
      );
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const s = summary;

  return (
    <AdminLayout
      title="Dashboard"
      subtitle="Today's bookings, fleet availability and money at a glance."
      actions={
        <button className="btn btn-outline" onClick={load}>
          ↻ Refresh
        </button>
      }
    >
      {error && <p className="notice notice-error">{error}</p>}

      {!s && !error && <p className="empty">Loading…</p>}

      {s && (
        <>
          <h3 className="muted" style={{ margin: "0 0 10px" }}>Bookings</h3>
          <div className="stat-grid">
            <Stat
              label="Need a driver"
              value={s.awaitingAssignment}
              note="Assign driver & car"
              to="/admin/bookings?view=needs-driver"
              tone={s.awaitingAssignment > 0 ? "#c2410c" : undefined}
            />
            <Stat
              label="Not confirmed"
              value={s.notConfirmed}
              note="Send WhatsApp confirmation"
              to="/admin/bookings?view=unconfirmed"
              tone={s.notConfirmed > 0 ? "#c2410c" : undefined}
            />
            <Stat label="Active trips" value={s.activeTrips} to="/admin/bookings?view=active" />
            <Stat label="Booked today" value={s.bookedToday} to="/admin/bookings" />
            <Stat label="Completed today" value={s.completedToday} to="/admin/bookings?view=completed" />
            <Stat label="Cancelled (all time)" value={s.cancelled} to="/admin/bookings?view=cancelled" />
          </div>

          <h3 className="muted" style={{ margin: "0 0 10px" }}>Fleet</h3>
          <div className="stat-grid">
            <Stat
              label="Drivers available"
              value={`${s.driversAvailable} / ${s.driversTotal}`}
              note={`${s.driversOnline} online in the app`}
              to="/admin/fleet"
            />
            <Stat
              label="Cars available"
              value={`${s.carsAvailable} / ${s.carsTotal}`}
              note={s.carsInService ? `${s.carsInService} in service` : "None in service"}
              to="/admin/fleet?tab=cars"
            />
          </div>

          <h3 className="muted" style={{ margin: "0 0 10px" }}>Money</h3>
          <div className="stat-grid">
            <Stat label="Collected today" value={formatMoney(s.revenueToday)} />
            <Stat label="This month" value={formatMoney(s.revenueMonth)} />
            <Stat label="All time" value={formatMoney(s.revenueTotal)} />
            <Stat
              label="To collect"
              value={formatMoney(s.outstandingAmount)}
              note={`${s.unpaidCompleted} completed trip(s) unpaid`}
              to="/admin/payments"
              tone={s.unpaidCompleted > 0 ? "#c2410c" : undefined}
            />
            <Stat
              label="Bank transfers to verify"
              value={s.pendingBankTransfers}
              to="/admin/payments"
              tone={s.pendingBankTransfers > 0 ? "#c2410c" : undefined}
            />
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3>Needs your attention</h3>
              <Link to="/admin/bookings" className="btn btn-sm btn-outline">
                All bookings →
              </Link>
            </div>

            {attention.length === 0 ? (
              <p className="empty">All bookings have a driver, a car and a confirmation. 👍</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Booking</th>
                      <th>Pickup time</th>
                      <th>Customer</th>
                      <th>Route</th>
                      <th>What to do</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attention.map((b) => (
                      <tr key={b.id}>
                        <td className="nowrap">
                          <Link to={`/admin/bookings?open=${b.id}`}>#{b.id}</Link>
                          <div><StatusPill status={b.status} /></div>
                        </td>
                        <td className="nowrap">{formatDateTime(b.pickupTime || b.pickupDate)}</td>
                        <td>
                          {b.customerName}
                          <div className="muted">{b.customerPhone}</div>
                        </td>
                        <td>
                          {b.pickupLocation} → {b.dropLocation}
                          <div className="muted">{b.cabType} · {b.tripType === "ROUND" ? "Round trip" : "One way"}</div>
                        </td>
                        <td>
                          <Link to={`/admin/bookings?open=${b.id}`} className="btn btn-sm btn-primary">
                            {b.status === "REQUESTED" || !b.vehicle
                              ? "Assign driver & car"
                              : "Send confirmation"}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </AdminLayout>
  );
}

export default AdminDashboard;
