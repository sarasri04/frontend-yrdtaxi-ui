import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "../components/admin/AdminLayout";
import { apiDelete, apiGet, apiPost } from "../services/api";
import { formatMoney } from "../utils/booking";

const EMPTY = { fromLocation: "", toLocation: "", baseFare: 1540, pricePerKm: 14 };

function AdminRoutePricing() {
  const [routes, setRoutes] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await apiGet("/routes", "Could not load routes.");
      setRoutes(Array.isArray(data) ? data : []);
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const addRoute = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await apiPost(
        "/routes",
        { ...form, baseFare: Number(form.baseFare), pricePerKm: Number(form.pricePerKm) },
        "Could not add the route."
      );
      setForm(EMPTY);
      setNotice({ type: "ok", text: `Route ${form.fromLocation} → ${form.toLocation} added.` });
      load();
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const deleteRoute = async (r) => {
    if (!window.confirm(`Delete route ${r.fromLocation} → ${r.toLocation}?`)) return;
    try {
      await apiDelete(`/routes/${r.id}`, "Could not delete the route.");
      setNotice({ type: "ok", text: "Route deleted." });
      load();
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  };

  const q = search.trim().toLowerCase();
  const visible = routes.filter(
    (r) => !q || `${r.fromLocation} ${r.toLocation}`.toLowerCase().includes(q)
  );

  return (
    <AdminLayout title="Route Pricing" subtitle="Fixed prices for popular routes.">
      {notice && <p className={`notice notice-${notice.type}`}>{notice.text}</p>}

      <div className="panel">
        <h3>Add a route</h3>
        <form className="form-grid" onSubmit={addRoute}>
          <label className="field">
            From *
            <input name="fromLocation" value={form.fromLocation} onChange={handleChange} required />
          </label>
          <label className="field">
            To *
            <input name="toLocation" value={form.toLocation} onChange={handleChange} required />
          </label>
          <label className="field">
            Base fare (₹) *
            <input name="baseFare" type="number" min="0" value={form.baseFare} onChange={handleChange} required />
          </label>
          <label className="field">
            Price per km (₹) *
            <input name="pricePerKm" type="number" min="0" step="0.5" value={form.pricePerKm} onChange={handleChange} required />
          </label>
          <button className="btn btn-primary" disabled={busy}>
            + Add route
          </button>
        </form>
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Search a place…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <p className="empty">Loading routes…</p>
      ) : visible.length === 0 ? (
        <div className="panel">
          <p className="empty">No routes yet.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Route</th>
                <th className="num">Base fare</th>
                <th className="num">Price / km</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id}>
                  <td>
                    <b>{r.fromLocation}</b> → <b>{r.toLocation}</b>
                  </td>
                  <td className="num">{formatMoney(r.baseFare)}</td>
                  <td className="num">{formatMoney(r.pricePerKm)}</td>
                  <td className="num">
                    <button className="btn btn-sm btn-outline" onClick={() => deleteRoute(r)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}

export default AdminRoutePricing;
