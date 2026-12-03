import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "../components/admin/AdminLayout";
import BookingPanel from "../components/admin/BookingPanel";
import StatusPill from "../components/ui/StatusPill";
import { getAllBookings, getFleet } from "../services/adminApi";
import { formatDateTime, formatMoney, isActiveTripStatus, isPaid } from "../utils/booking";

const REFRESH_MS = 30000;

// Quick filters (also reachable from the dashboard via ?view=...)
const VIEWS = {
  all: { label: "All bookings", test: () => true },
  "needs-driver": { label: "Need a driver", test: (b) => b.status === "REQUESTED" },
  unconfirmed: {
    label: "Not confirmed to customer",
    test: (b) => isActiveTripStatus(b.status) && (!b.vehicle || !b.confirmationSentAt),
  },
  active: { label: "Active trips", test: (b) => isActiveTripStatus(b.status) },
  completed: { label: "Completed", test: (b) => b.status === "COMPLETED" || b.status === "PAID" },
  unpaid: { label: "Completed, not paid", test: (b) => b.status === "COMPLETED" && !isPaid(b) },
  cancelled: { label: "Cancelled", test: (b) => b.status === "CANCELLED" },
};

const matchesSearch = (b, q) => {
  if (!q) return true;
  const text = [
    b.id,
    b.customerName,
    b.customerPhone,
    b.customerEmail,
    b.pickupLocation,
    b.dropLocation,
    b.driver?.name,
    b.vehicle?.vehicleNumber,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word.replace(/^#/, "")));
};

function AdminBookings() {
  const [params, setParams] = useSearchParams();
  const [bookings, setBookings] = useState([]);
  const [fleet, setFleet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState(params.get("q") || "");
  const [openId, setOpenId] = useState(params.get("open") ? Number(params.get("open")) : null);

  const view = VIEWS[params.get("view")] ? params.get("view") : "all";

  const load = useCallback(async () => {
    try {
      const [list, f] = await Promise.all([getAllBookings(), getFleet()]);
      setBookings((Array.isArray(list) ? list : []).sort((a, b) => b.id - a.id));
      setFleet(f);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const setView = (v) => {
    const next = new URLSearchParams(params);
    if (v === "all") next.delete("view");
    else next.set("view", v);
    next.delete("open");
    setParams(next, { replace: true });
  };

  const counts = useMemo(() => {
    const c = {};
    Object.entries(VIEWS).forEach(([key, v]) => {
      c[key] = bookings.filter(v.test).length;
    });
    return c;
  }, [bookings]);

  const visible = bookings.filter(VIEWS[view].test).filter((b) => matchesSearch(b, search.trim()));
  const open = openId ? bookings.find((b) => b.id === openId) : null;

  const closePanel = () => {
    setOpenId(null);
    if (params.get("open")) {
      const next = new URLSearchParams(params);
      next.delete("open");
      setParams(next, { replace: true });
    }
  };

  return (
    <AdminLayout
      title="Bookings"
      subtitle="Assign a driver and car, then send the confirmation to the customer on WhatsApp."
      actions={
        <button className="btn btn-outline" onClick={load}>
          ↻ Refresh
        </button>
      }
    >
      {error && <p className="notice notice-error">{error}</p>}

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search booking #, customer, phone, place, driver, car number…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={view} onChange={(e) => setView(e.target.value)}>
          {Object.entries(VIEWS).map(([key, v]) => (
            <option key={key} value={key}>
              {v.label} ({counts[key] || 0})
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="empty">Loading bookings…</p>
      ) : visible.length === 0 ? (
        <div className="panel">
          <p className="empty">No bookings match this filter.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Pickup time</th>
                <th>Customer</th>
                <th>Route</th>
                <th>Driver / car</th>
                <th className="num">Fare</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((b) => {
                const needsDriver = b.status === "REQUESTED" || (isActiveTripStatus(b.status) && !b.vehicle);
                const needsConfirm =
                  isActiveTripStatus(b.status) && b.vehicle && !b.confirmationSentAt;
                return (
                  <tr key={b.id}>
                    <td className="nowrap">
                      <b>#{b.id}</b>
                      <div style={{ marginTop: 4 }}>
                        <StatusPill status={b.status} />
                      </div>
                    </td>
                    <td className="nowrap">{formatDateTime(b.pickupTime || b.pickupDate)}</td>
                    <td>
                      {b.customerName || "-"}
                      <div className="muted">{b.customerPhone}</div>
                    </td>
                    <td>
                      {b.pickupLocation} → {b.dropLocation}
                      <div className="muted">
                        {b.cabType} · {b.tripType === "ROUND" ? "Round trip" : "One way"} · {b.distance} km
                      </div>
                    </td>
                    <td>
                      {b.driver ? b.driver.name : <span className="muted">No driver</span>}
                      <div className="muted">{b.vehicle ? b.vehicle.vehicleNumber : "No car"}</div>
                      {needsConfirm && <StatusPill label="Not confirmed" tone="orange" />}
                    </td>
                    <td className="num">
                      {formatMoney(b.totalFare)}
                      <div>
                        {isPaid(b) ? (
                          <StatusPill label="Paid" tone="green" />
                        ) : (
                          <StatusPill label="Unpaid" tone="grey" />
                        )}
                      </div>
                    </td>
                    <td className="nowrap">
                      <button
                        className={`btn btn-sm ${needsDriver || needsConfirm ? "btn-primary" : "btn-outline"}`}
                        onClick={() => setOpenId(b.id)}
                      >
                        {needsDriver ? "Assign" : needsConfirm ? "Confirm" : "Open"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <BookingPanel
          key={open.id}
          booking={open}
          fleet={fleet}
          onClose={closePanel}
          onChanged={load}
        />
      )}
    </AdminLayout>
  );
}

export default AdminBookings;
