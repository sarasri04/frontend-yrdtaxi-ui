import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "../components/admin/AdminLayout";
import StatusPill from "../components/ui/StatusPill";
import { apiDelete, apiGet, apiPost, apiPut } from "../services/api";
import { formatMoney } from "../utils/booking";

const EMPTY = { code: "", type: "FLAT", value: "", active: true };

function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await apiGet("/coupons", "Could not load coupons.");
      setCoupons(Array.isArray(data) ? data : []);
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const resetForm = () => {
    setForm(EMPTY);
    setEditId(null);
  };

  const saveCoupon = async (e) => {
    e.preventDefault();
    if (form.type === "PERCENT" && (Number(form.value) <= 0 || Number(form.value) > 100)) {
      setNotice({ type: "error", text: "Percentage must be between 1 and 100." });
      return;
    }

    setBusy(true);
    setNotice(null);
    const body = { ...form, code: form.code.trim().toUpperCase(), value: Number(form.value) };
    try {
      if (editId) await apiPut(`/coupons/${editId}`, body, "Could not update the coupon.");
      else await apiPost("/coupons", body, "Could not add the coupon.");
      setNotice({ type: "ok", text: editId ? "Coupon updated." : `Coupon ${body.code} added.` });
      resetForm();
      load();
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const editCoupon = (c) => {
    setEditId(c.id);
    setForm({ code: c.code, type: c.type, value: c.value, active: c.active });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteCoupon = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    try {
      await apiDelete(`/coupons/${c.id}`, "Could not delete the coupon.");
      setNotice({ type: "ok", text: "Coupon deleted." });
      load();
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  };

  return (
    <AdminLayout title="Coupons" subtitle="Discount codes customers can apply when booking.">
      {notice && <p className={`notice notice-${notice.type}`}>{notice.text}</p>}

      <div className="panel">
        <h3>{editId ? `Edit coupon ${form.code}` : "Add a coupon"}</h3>
        <form className="form-grid" onSubmit={saveCoupon}>
          <label className="field">
            Code *
            <input name="code" placeholder="WELCOME100" value={form.code} onChange={handleChange} required />
          </label>
          <label className="field">
            Discount type
            <select name="type" value={form.type} onChange={handleChange}>
              <option value="FLAT">Flat amount (₹)</option>
              <option value="PERCENT">Percentage (%)</option>
            </select>
          </label>
          <label className="field">
            Value *
            <input name="value" type="number" min="1" value={form.value} onChange={handleChange} required />
          </label>
          <label className="field field-check">
            <input type="checkbox" name="active" checked={form.active} onChange={handleChange} />
            Active
          </label>
          <div className="btn-row">
            <button className="btn btn-primary" disabled={busy}>
              {editId ? "Save changes" : "+ Add coupon"}
            </button>
            {editId && (
              <button type="button" className="btn btn-outline" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {loading ? (
        <p className="empty">Loading coupons…</p>
      ) : coupons.length === 0 ? (
        <div className="panel">
          <p className="empty">No coupons yet.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td>
                    <b>{c.code}</b>
                  </td>
                  <td>{c.type === "PERCENT" ? `${c.value}% off` : `${formatMoney(c.value)} off`}</td>
                  <td>
                    {c.active ? <StatusPill label="Active" tone="green" /> : <StatusPill label="Inactive" tone="grey" />}
                  </td>
                  <td className="num">
                    <div className="btn-row" style={{ justifyContent: "flex-end" }}>
                      <button className="btn btn-sm btn-outline" onClick={() => editCoupon(c)}>
                        Edit
                      </button>
                      <button className="btn btn-sm btn-outline" onClick={() => deleteCoupon(c)}>
                        Delete
                      </button>
                    </div>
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

export default AdminCoupons;
