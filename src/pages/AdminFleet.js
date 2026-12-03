import React, { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AdminLayout from "../components/admin/AdminLayout";
import Modal from "../components/ui/Modal";
import StatusPill from "../components/ui/StatusPill";
import {
  createDriver,
  createVehicle,
  deleteDriver,
  deleteVehicle,
  getFleet,
  updateDriver,
  updateVehicle,
} from "../services/adminApi";
import { CAB_TYPES, formatDateTime } from "../utils/booking";

const AVAILABILITY = {
  AVAILABLE: { label: "Available", tone: "green" },
  ON_TRIP: { label: "On trip", tone: "blue" },
  IN_SERVICE: { label: "In service", tone: "orange" },
  INACTIVE: { label: "Inactive", tone: "grey" },
};

const EMPTY_DRIVER = { name: "", phone: "", licenseNumber: "", accountEmail: "" };
const EMPTY_CAR = {
  vehicleNumber: "",
  cabType: "SWIFT",
  vehicleStatus: "ACTIVE",
  brand: "",
  model: "",
  color: "",
  fuelType: "",
  seatCapacity: "",
  rcNumber: "",
  insuranceNumber: "",
  permitNumber: "",
};

function Availability({ row }) {
  const info = AVAILABILITY[row.availability] || { label: row.availability, tone: "grey" };
  return (
    <>
      <StatusPill label={info.label} tone={info.tone} />
      {row.currentBookingId && (
        <div className="muted" style={{ marginTop: 4 }}>
          <Link to={`/admin/bookings?open=${row.currentBookingId}`}>Booking #{row.currentBookingId}</Link>
        </div>
      )}
    </>
  );
}

function DriverForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={initial.id ? `Edit driver — ${initial.name}` : "Add driver"} onClose={onClose}>
      {error && <p className="notice notice-error">{error}</p>}
      <form className="form-grid" onSubmit={submit}>
        <label className="field">
          Name *
          <input required value={form.name} onChange={set("name")} />
        </label>
        <label className="field">
          Phone *
          <input required inputMode="tel" placeholder="10-digit mobile" value={form.phone} onChange={set("phone")} />
        </label>
        <label className="field">
          Licence number
          <input value={form.licenseNumber || ""} onChange={set("licenseNumber")} />
        </label>
        <label className="field">
          Driver app login (email)
          <input
            type="email"
            placeholder="Registered DRIVER account email"
            value={form.accountEmail || ""}
            onChange={set("accountEmail")}
          />
        </label>
        <p className="muted" style={{ gridColumn: "1 / -1", margin: 0 }}>
          Link the driver's login so they see their trips in the driver app. They register as “Driver” first.
          Leave empty if the driver doesn't use the app.
        </p>
        <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
          <button className="btn btn-primary" disabled={busy}>
            {initial.id ? "Save changes" : "Add driver"}
          </button>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}

function CarForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave({ ...form, seatCapacity: form.seatCapacity ? Number(form.seatCapacity) : null });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={initial.id ? `Edit car — ${initial.vehicleNumber}` : "Add car"} onClose={onClose}>
      {error && <p className="notice notice-error">{error}</p>}
      <form className="form-grid" onSubmit={submit}>
        <label className="field">
          Car number *
          <input required placeholder="TN48AB1234" value={form.vehicleNumber} onChange={set("vehicleNumber")} />
        </label>
        <label className="field">
          Car type *
          <select value={form.cabType || "SWIFT"} onChange={set("cabType")}>
            {CAB_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Status
          <select value={form.vehicleStatus || "ACTIVE"} onChange={set("vehicleStatus")}>
            <option value="ACTIVE">Active (can be booked)</option>
            <option value="SERVICE">In service / repair</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </label>
        <label className="field">
          Brand
          <input placeholder="Maruti" value={form.brand || ""} onChange={set("brand")} />
        </label>
        <label className="field">
          Model
          <input placeholder="Swift Dzire" value={form.model || ""} onChange={set("model")} />
        </label>
        <label className="field">
          Colour
          <input value={form.color || ""} onChange={set("color")} />
        </label>
        <label className="field">
          Fuel
          <select value={form.fuelType || ""} onChange={set("fuelType")}>
            <option value="">-</option>
            <option>Petrol</option>
            <option>Diesel</option>
            <option>CNG</option>
            <option>Electric</option>
          </select>
        </label>
        <label className="field">
          Seats
          <input type="number" min="1" max="12" value={form.seatCapacity ?? ""} onChange={set("seatCapacity")} />
        </label>
        <label className="field">
          RC number
          <input value={form.rcNumber || ""} onChange={set("rcNumber")} />
        </label>
        <label className="field">
          Insurance number
          <input value={form.insuranceNumber || ""} onChange={set("insuranceNumber")} />
        </label>
        <label className="field">
          Permit number
          <input value={form.permitNumber || ""} onChange={set("permitNumber")} />
        </label>
        <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
          <button className="btn btn-primary" disabled={busy}>
            {initial.id ? "Save changes" : "Add car"}
          </button>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AdminFleet() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "cars" ? "cars" : "drivers";
  const [fleet, setFleet] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editDriver, setEditDriver] = useState(null);
  const [editCar, setEditCar] = useState(null);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      setFleet(await getFleet());
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setTab = (t) => setParams(t === "cars" ? { tab: "cars" } : {}, { replace: true });

  const saveDriver = async (form) => {
    const body = {
      name: form.name,
      phone: form.phone,
      licenseNumber: form.licenseNumber,
      accountEmail: form.accountEmail,
    };
    if (form.id) await updateDriver(form.id, body);
    else await createDriver(body);
    setNotice(form.id ? "Driver updated." : "Driver added.");
    load();
  };

  const saveCar = async (form) => {
    const { id, availability, currentBookingId, ...body } = form;
    if (id) await updateVehicle(id, body);
    else await createVehicle(body);
    setNotice(id ? "Car updated." : "Car added.");
    load();
  };

  const removeDriver = async (d) => {
    if (!window.confirm(`Delete driver ${d.name}?`)) return;
    try {
      await deleteDriver(d.id);
      setNotice("Driver deleted.");
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const removeCar = async (v) => {
    if (!window.confirm(`Delete car ${v.vehicleNumber}?`)) return;
    try {
      await deleteVehicle(v.id);
      setNotice("Car deleted.");
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const q = search.trim().toLowerCase();
  const drivers = (fleet?.drivers || []).filter(
    (d) => !q || [d.name, d.phone, d.licenseNumber, d.accountEmail].join(" ").toLowerCase().includes(q)
  );
  const cars = (fleet?.vehicles || []).filter(
    (v) => !q || [v.vehicleNumber, v.cabType, v.brand, v.model, v.color].join(" ").toLowerCase().includes(q)
  );

  const freeDrivers = (fleet?.drivers || []).filter((d) => d.availability === "AVAILABLE").length;
  const freeCars = (fleet?.vehicles || []).filter((v) => v.availability === "AVAILABLE");
  const freeByType = CAB_TYPES.map((t) => `${t} ${freeCars.filter((v) => v.cabType === t).length}`).join(" · ");

  return (
    <AdminLayout
      title="Drivers & Cars"
      subtitle="Who and which car is free right now. Assign them to bookings from the Bookings page."
      actions={
        tab === "drivers" ? (
          <button className="btn btn-primary" onClick={() => setEditDriver(EMPTY_DRIVER)}>
            + Add driver
          </button>
        ) : (
          <button className="btn btn-primary" onClick={() => setEditCar(EMPTY_CAR)}>
            + Add car
          </button>
        )
      }
    >
      {error && <p className="notice notice-error">{error}</p>}
      {notice && <p className="notice notice-ok">{notice}</p>}

      {fleet && (
        <div className="stat-grid">
          <div className="stat">
            <span>Drivers free</span>
            <b>{freeDrivers} / {fleet.drivers.length}</b>
            <small>{fleet.drivers.filter((d) => d.online).length} online in the driver app</small>
          </div>
          <div className="stat">
            <span>Cars free</span>
            <b>{freeCars.length} / {fleet.vehicles.length}</b>
            <small>{freeByType}</small>
          </div>
        </div>
      )}

      <div className="toolbar">
        <div className="btn-row">
          <button
            className={`btn ${tab === "drivers" ? "btn-secondary" : "btn-outline"}`}
            onClick={() => setTab("drivers")}
          >
            👨‍✈️ Drivers ({fleet?.drivers.length ?? 0})
          </button>
          <button
            className={`btn ${tab === "cars" ? "btn-secondary" : "btn-outline"}`}
            onClick={() => setTab("cars")}
          >
            🚗 Cars ({fleet?.vehicles.length ?? 0})
          </button>
        </div>
        <input
          type="search"
          placeholder={tab === "drivers" ? "Search name, phone, licence…" : "Search number, type, model…"}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {!fleet && !error && <p className="empty">Loading…</p>}

      {fleet && tab === "drivers" && (
        drivers.length === 0 ? (
          <div className="panel">
            <p className="empty">No drivers yet. Click “+ Add driver”.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Licence</th>
                  <th>App login</th>
                  <th>App status</th>
                  <th>Availability</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <b>{d.name}</b>
                      <div className="muted">
                        <a href={`tel:${d.phone}`}>{d.phone}</a>
                      </div>
                    </td>
                    <td>{d.licenseNumber || <span className="muted">-</span>}</td>
                    <td>{d.accountEmail || <span className="muted">Not linked</span>}</td>
                    <td>
                      {d.online ? <StatusPill label="Online" tone="green" /> : <StatusPill label="Offline" tone="grey" />}
                      {d.lastSeen && <div className="muted">seen {formatDateTime(d.lastSeen)}</div>}
                    </td>
                    <td>
                      <Availability row={d} />
                    </td>
                    <td className="nowrap">
                      <div className="btn-row">
                        <button className="btn btn-sm btn-outline" onClick={() => setEditDriver({ ...d })}>
                          Edit
                        </button>
                        <button className="btn btn-sm btn-outline" onClick={() => removeDriver(d)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {fleet && tab === "cars" && (
        cars.length === 0 ? (
          <div className="panel">
            <p className="empty">No cars yet. Click “+ Add car”.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Car</th>
                  <th>Type</th>
                  <th>Details</th>
                  <th>Documents</th>
                  <th>Availability</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {cars.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <b>{v.vehicleNumber}</b>
                    </td>
                    <td>{v.cabType || <span className="muted">-</span>}</td>
                    <td>
                      {[v.color, v.brand, v.model].filter(Boolean).join(" ") || <span className="muted">-</span>}
                      <div className="muted">
                        {[v.fuelType, v.seatCapacity ? `${v.seatCapacity} seats` : ""].filter(Boolean).join(" · ")}
                      </div>
                    </td>
                    <td className="muted">
                      {v.rcNumber ? `RC ${v.rcNumber}` : "RC -"}
                      <br />
                      {v.insuranceNumber ? `Ins. ${v.insuranceNumber}` : "Ins. -"}
                    </td>
                    <td>
                      <Availability row={v} />
                    </td>
                    <td className="nowrap">
                      <div className="btn-row">
                        <button className="btn btn-sm btn-outline" onClick={() => setEditCar({ ...EMPTY_CAR, ...v })}>
                          Edit
                        </button>
                        <button className="btn btn-sm btn-outline" onClick={() => removeCar(v)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {editDriver && (
        <DriverForm initial={editDriver} onSave={saveDriver} onClose={() => setEditDriver(null)} />
      )}
      {editCar && <CarForm initial={editCar} onSave={saveCar} onClose={() => setEditCar(null)} />}
    </AdminLayout>
  );
}

export default AdminFleet;
