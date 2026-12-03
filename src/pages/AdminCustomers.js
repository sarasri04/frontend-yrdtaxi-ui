import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../components/admin/AdminLayout";
import StatusPill from "../components/ui/StatusPill";
import { getCustomers } from "../services/adminApi";
import { formatDateTime, formatMoney, whatsappLink } from "../utils/booking";

const FILTERS = {
  all: { label: "All customers", test: () => true },
  registered: { label: "Registered accounts", test: (c) => c.registered },
  guest: { label: "Guest bookings only", test: (c) => !c.registered },
  outstanding: { label: "Has unpaid trips", test: (c) => c.outstanding > 0 },
  repeat: { label: "Repeat customers (2+ trips)", test: (c) => c.bookings >= 2 },
};

function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    try {
      const list = await getCustomers();
      setCustomers(Array.isArray(list) ? list : []);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const q = search.trim().toLowerCase();
  const visible = customers
    .filter(FILTERS[filter].test)
    .filter((c) => !q || [c.name, c.phone, c.email].join(" ").toLowerCase().includes(q));

  const registered = customers.filter((c) => c.registered).length;
  const totalPaid = customers.reduce((s, c) => s + Number(c.totalPaid || 0), 0);

  return (
    <AdminLayout
      title="Customers"
      subtitle="Registered accounts and everyone who booked, with their trips and payments."
      actions={
        <button className="btn btn-outline" onClick={load}>
          ↻ Refresh
        </button>
      }
    >
      {error && <p className="notice notice-error">{error}</p>}

      <div className="stat-grid">
        <div className="stat">
          <span>Customers</span>
          <b>{customers.length}</b>
          <small>{registered} registered · {customers.length - registered} guests</small>
        </div>
        <div className="stat">
          <span>Repeat customers</span>
          <b>{customers.filter((c) => c.bookings >= 2).length}</b>
        </div>
        <div className="stat">
          <span>Total paid by customers</span>
          <b>{formatMoney(totalPaid)}</b>
        </div>
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search name, phone or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          {Object.entries(FILTERS).map(([key, f]) => (
            <option key={key} value={key}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="empty">Loading customers…</p>
      ) : visible.length === 0 ? (
        <div className="panel">
          <p className="empty">No customers found.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact</th>
                <th className="num">Trips</th>
                <th className="num">Paid</th>
                <th className="num">To collect</th>
                <th>Last booking</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((c, i) => {
                const wa = whatsappLink(c.phone, `Hi ${c.name || ""}, this is YRD TAXI. `);
                return (
                  <tr key={`${c.email || c.phone || i}`}>
                    <td>
                      <b>{c.name || "-"}</b>
                      <div style={{ marginTop: 4 }}>
                        {c.registered ? (
                          <StatusPill label="Registered" tone="blue" />
                        ) : (
                          <StatusPill label="Guest" tone="grey" />
                        )}
                      </div>
                    </td>
                    <td>
                      {c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : <span className="muted">No phone</span>}
                      <div className="muted">{c.email || "No email"}</div>
                    </td>
                    <td className="num">
                      {c.bookings}
                      <div className="muted">
                        {c.completedTrips} done{c.cancelledTrips ? ` · ${c.cancelledTrips} cancelled` : ""}
                      </div>
                    </td>
                    <td className="num">{formatMoney(c.totalPaid)}</td>
                    <td className="num" style={c.outstanding > 0 ? { color: "#c2410c", fontWeight: 700 } : undefined}>
                      {formatMoney(c.outstanding)}
                    </td>
                    <td className="nowrap">
                      {c.lastBookingId ? (
                        <Link to={`/admin/bookings?open=${c.lastBookingId}`}>#{c.lastBookingId}</Link>
                      ) : (
                        "-"
                      )}
                      <div className="muted">{formatDateTime(c.lastBooking)}</div>
                    </td>
                    <td className="nowrap">
                      <div className="btn-row">
                        {c.bookings > 0 && (
                          <Link
                            className="btn btn-sm btn-outline"
                            to={`/admin/bookings?q=${encodeURIComponent(c.phone || c.email || c.name)}`}
                          >
                            Bookings
                          </Link>
                        )}
                        {wa && (
                          <a className="btn btn-sm btn-whatsapp" href={wa} target="_blank" rel="noreferrer">
                            WhatsApp
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}

export default AdminCustomers;
