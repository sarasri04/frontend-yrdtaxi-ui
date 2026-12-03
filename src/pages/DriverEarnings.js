import React, { useEffect, useState } from "react";
import "../styles/pages.css";
import { getCompletedTrips, getDriverEarnings, getMyDriver } from "../services/driverApi";
import { driverShare, formatDateTime, formatMoney } from "../utils/driverTrip";

function DriverEarnings() {
  const [earnings, setEarnings] = useState(null);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const me = await getMyDriver();
        const [summary, completed] = await Promise.all([
          getDriverEarnings(me.id),
          getCompletedTrips(me.id),
        ]);
        if (cancelled) return;
        setEarnings(summary);
        setTrips(Array.isArray(completed) ? completed : []);
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="calculate-page">
      <h2>💰 Driver Earnings</h2>

      {loading && <p className="driver-empty">Loading…</p>}
      {error && <p className="driver-notice driver-notice-error">{error}</p>}

      {earnings && (
        <div className="fare-summary-card">
          <div className="driver-stats">
            <div>
              <span>Today</span>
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
          <p className="driver-hint">Earnings = trip fare without toll charges.</p>
        </div>
      )}

      {!loading && !error && (
        <div className="fare-summary-card">
          <h3>Completed trips</h3>
          {trips.length === 0 ? (
            <p className="driver-empty">No completed trips yet.</p>
          ) : (
            <div className="driver-table-wrap">
              <table className="driver-table">
                <thead>
                  <tr>
                    <th>Booking</th>
                    <th>Completed</th>
                    <th>Route</th>
                    <th>Km</th>
                    <th>Fare</th>
                    <th>Tolls</th>
                    <th>Your earning</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.map((b) => (
                    <tr key={b.id}>
                      <td>#{b.id}</td>
                      <td>{formatDateTime(b.endTime)}</td>
                      <td>{b.pickupLocation} → {b.dropLocation}</td>
                      <td>{b.distance}</td>
                      <td>{formatMoney(b.totalFare)}</td>
                      <td>{formatMoney(b.tollFees)}</td>
                      <td><b>{formatMoney(driverShare(b))}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DriverEarnings;
