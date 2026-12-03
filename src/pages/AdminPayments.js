import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../components/admin/AdminLayout";
import StatusPill from "../components/ui/StatusPill";
import {
  approveBankTransfer,
  getAllBookings,
  getPayments,
  getPendingBankTransfers,
  recordPayment,
  rejectBankTransfer,
} from "../services/adminApi";
import { downloadInvoicePdf } from "../services/api";
import { formatDateTime, formatMoney, isPaid } from "../utils/booking";

const PAYMENT_TONE = { SUCCESS: "green", PENDING: "orange", FAILED: "red", REFUNDED: "grey" };

const paymentState = (p) => p.paymentStatus || p.status || "-";

const methodLabel = (m) =>
  ({ RAZORPAY: "Online (Razorpay)", BANK_TRANSFER: "Bank transfer", CASH: "Cash", UPI: "UPI" }[m] || m || "-");

const isLink = (s) => typeof s === "string" && /^(https?:|data:)/.test(s);

const monthKey = (value) => (value ? String(value).slice(0, 7) : "");

// CSV for accounting (opens in Excel / Google Sheets).
const downloadCsv = (rows, name) => {
  const header = ["Payment ID", "Date", "Booking", "Customer", "Phone", "Method", "Transaction ID", "Status", "Amount"];
  const lines = rows.map((p) =>
    [
      p.id,
      p.paymentTime || "",
      p.booking?.id || "",
      p.booking?.customerName || "",
      p.booking?.customerPhone || "",
      methodLabel(p.paymentMethod),
      p.transactionId || p.razorpayPaymentId || "",
      paymentState(p),
      p.amount,
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",")
  );
  const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [pending, setPending] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [methods, setMethods] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("");

  const load = useCallback(async () => {
    try {
      const [all, pend, list] = await Promise.all([getPayments(), getPendingBankTransfers(), getAllBookings()]);
      setPayments(Array.isArray(all) ? all : []);
      setPending(Array.isArray(pend) ? pend : []);
      setBookings(Array.isArray(list) ? list : []);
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

  const act = async (id, action, okText) => {
    setBusyId(id);
    setNotice(null);
    try {
      await action();
      setNotice({ type: "ok", text: okText });
      load();
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  const unpaid = bookings
    .filter((b) => b.status === "COMPLETED" && !isPaid(b))
    .sort((a, b) => b.id - a.id);

  const paidBookings = bookings.filter(isPaid);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const collectedTotal = paidBookings.reduce((s, b) => s + Number(b.totalFare || 0), 0);
  const collectedMonth = payments
    .filter((p) => paymentState(p) === "SUCCESS" && monthKey(p.paymentTime) === thisMonth)
    .reduce((s, p) => s + Number(p.amount || 0), 0);
  const toCollect = unpaid.reduce((s, b) => s + Number(b.totalFare || 0), 0);

  const months = useMemo(
    () => [...new Set(payments.map((p) => monthKey(p.paymentTime)).filter(Boolean))].sort().reverse(),
    [payments]
  );

  const q = search.trim().toLowerCase();
  const history = payments.filter(
    (p) =>
      (!month || monthKey(p.paymentTime) === month) &&
      (!q ||
        [p.id, p.booking?.id, p.booking?.customerName, p.booking?.customerPhone, p.transactionId, p.paymentMethod]
          .join(" ")
          .toLowerCase()
          .includes(q))
  );
  const historyTotal = history
    .filter((p) => paymentState(p) === "SUCCESS")
    .reduce((s, p) => s + Number(p.amount || 0), 0);

  return (
    <AdminLayout
      title="Payments & Billing"
      subtitle="Verify bank transfers, record cash/UPI collected by drivers, and see every payment."
      actions={
        <button className="btn btn-outline" onClick={load}>
          ↻ Refresh
        </button>
      }
    >
      {error && <p className="notice notice-error">{error}</p>}
      {notice && <p className={`notice notice-${notice.type}`}>{notice.text}</p>}

      <div className="stat-grid">
        <div className="stat">
          <span>Collected (all paid bookings)</span>
          <b>{formatMoney(collectedTotal)}</b>
        </div>
        <div className="stat">
          <span>Payments this month</span>
          <b>{formatMoney(collectedMonth)}</b>
        </div>
        <div className="stat">
          <span>To collect</span>
          <b style={toCollect ? { color: "#c2410c" } : undefined}>{formatMoney(toCollect)}</b>
          <small>{unpaid.length} completed trip(s) unpaid</small>
        </div>
        <div className="stat">
          <span>Bank transfers to verify</span>
          <b style={pending.length ? { color: "#c2410c" } : undefined}>{pending.length}</b>
        </div>
      </div>

      {loading && <p className="empty">Loading…</p>}

      {!loading && pending.length > 0 && (
        <div className="panel">
          <h3>Bank transfers waiting for verification</h3>
          <p className="muted" style={{ marginTop: -6 }}>
            Check the amount and transaction ID in your bank statement before approving.
          </p>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Submitted</th>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Transaction ID</th>
                  <th className="num">Amount</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pending.map((p) => (
                  <tr key={p.id}>
                    <td className="nowrap">{formatDateTime(p.paymentTime)}</td>
                    <td>
                      <Link to={`/admin/bookings?open=${p.booking?.id}`}>#{p.booking?.id}</Link>
                    </td>
                    <td>
                      {p.booking?.customerName}
                      <div className="muted">{p.booking?.customerPhone}</div>
                    </td>
                    <td>
                      <b>{p.transactionId}</b>
                      {p.paymentProof && (
                        <div className="muted">
                          {isLink(p.paymentProof) ? (
                            <a href={p.paymentProof} target="_blank" rel="noreferrer">
                              View proof
                            </a>
                          ) : (
                            p.paymentProof
                          )}
                        </div>
                      )}
                    </td>
                    <td className="num">{formatMoney(p.amount)}</td>
                    <td className="nowrap">
                      <div className="btn-row">
                        <button
                          className="btn btn-sm btn-success"
                          disabled={busyId === p.id}
                          onClick={() =>
                            window.confirm(`Approve ${formatMoney(p.amount)} for booking #${p.booking?.id}?`) &&
                            act(p.id, () => approveBankTransfer(p.id), "Payment approved. Booking marked paid.")
                          }
                        >
                          Approve
                        </button>
                        <button
                          className="btn btn-sm btn-outline"
                          disabled={busyId === p.id}
                          onClick={() =>
                            window.confirm("Reject this bank transfer?") &&
                            act(p.id, () => rejectBankTransfer(p.id), "Payment rejected.")
                          }
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && (
        <div className="panel">
          <h3>Completed trips not yet paid</h3>
          {unpaid.length === 0 ? (
            <p className="empty">Nothing to collect. 👍</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Booking</th>
                    <th>Completed</th>
                    <th>Customer</th>
                    <th>Driver</th>
                    <th className="num">Amount</th>
                    <th>Record payment</th>
                  </tr>
                </thead>
                <tbody>
                  {unpaid.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <Link to={`/admin/bookings?open=${b.id}`}>#{b.id}</Link>
                      </td>
                      <td className="nowrap">{formatDateTime(b.endTime)}</td>
                      <td>
                        {b.customerName}
                        <div className="muted">{b.customerPhone}</div>
                      </td>
                      <td>{b.driver?.name || "-"}</td>
                      <td className="num">{formatMoney(b.totalFare)}</td>
                      <td className="nowrap">
                        <div className="btn-row">
                          <select
                            style={{ width: "auto" }}
                            value={methods[b.id] || "CASH"}
                            onChange={(e) => setMethods({ ...methods, [b.id]: e.target.value })}
                          >
                            <option value="CASH">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="BANK_TRANSFER">Bank transfer</option>
                          </select>
                          <button
                            className="btn btn-sm btn-success"
                            disabled={busyId === b.id}
                            onClick={() => {
                              const m = methods[b.id] || "CASH";
                              if (!window.confirm(`Record ${formatMoney(b.totalFare)} received by ${methodLabel(m)}?`)) return;
                              act(b.id, () => recordPayment(b.id, b.totalFare, m), `Booking #${b.id} marked paid.`);
                            }}
                          >
                            Mark paid
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!loading && (
        <div className="panel">
          <div className="panel-head">
            <h3>Payment history</h3>
            <button
              className="btn btn-sm btn-outline"
              disabled={history.length === 0}
              onClick={() => downloadCsv(history, `yrd-taxi-payments${month ? `-${month}` : ""}.csv`)}
            >
              ⬇ Export CSV
            </button>
          </div>
          <div className="toolbar">
            <input
              type="search"
              placeholder="Search booking, customer, phone, transaction ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={month} onChange={(e) => setMonth(e.target.value)}>
              <option value="">All months</option>
              {months.map((m) => (
                <option key={m} value={m}>
                  {new Date(`${m}-01T00:00:00`).toLocaleString("en-IN", { month: "long", year: "numeric" })}
                </option>
              ))}
            </select>
          </div>

          {history.length === 0 ? (
            <p className="empty">No payments found.</p>
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Booking</th>
                      <th>Customer</th>
                      <th>Method</th>
                      <th>Reference</th>
                      <th>Status</th>
                      <th className="num">Amount</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((p) => (
                      <tr key={p.id}>
                        <td className="nowrap">{formatDateTime(p.paymentTime)}</td>
                        <td>
                          {p.booking ? <Link to={`/admin/bookings?open=${p.booking.id}`}>#{p.booking.id}</Link> : "-"}
                        </td>
                        <td>
                          {p.booking?.customerName || "-"}
                          <div className="muted">{p.booking?.customerPhone}</div>
                        </td>
                        <td>{methodLabel(p.paymentMethod)}</td>
                        <td className="muted">{p.transactionId || p.razorpayPaymentId || "-"}</td>
                        <td>
                          <StatusPill label={paymentState(p)} tone={PAYMENT_TONE[paymentState(p)] || "grey"} />
                        </td>
                        <td className="num">{formatMoney(p.amount)}</td>
                        <td>
                          {p.booking && paymentState(p) === "SUCCESS" && (
                            <button
                              className="btn btn-sm btn-outline"
                              onClick={() =>
                                downloadInvoicePdf(p.booking.id).catch((e) =>
                                  setNotice({ type: "error", text: e.message })
                                )
                              }
                            >
                              🧾 Invoice
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted" style={{ textAlign: "right", marginTop: 10 }}>
                Successful payments shown: <b>{formatMoney(historyTotal)}</b>
              </p>
            </>
          )}
        </div>
      )}
    </AdminLayout>
  );
}

export default AdminPayments;
