import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiPost } from "../services/api";

const LABELS = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very good", 5: "Excellent" };

function RatingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const booking = location.state?.booking;

  const [rating, setRating] = useState(5);
  const [review, setReview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!booking) {
    return (
      <div className="empty-state">
        <h2>Choose a ride to rate</h2>
        <p>Open “My Bookings” and click “Rate your ride” on a completed trip.</p>
        <Link to="/booking-history" className="btn btn-primary">
          My Bookings
        </Link>
      </div>
    );
  }

  const submitReview = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiPost(
        "/ratings",
        { bookingId: booking.id, stars: Number(rating), review },
        "Could not submit your rating."
      );
      alert("⭐ Thank you for your feedback!");
      navigate("/booking-history");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page page-narrow">
      <div className="page-head">
        <div>
          <h1>Rate your ride</h1>
          <p>
            Booking #{booking.id} · {booking.pickupLocation} → {booking.dropLocation}
            {booking.driver ? ` · Driver ${booking.driver.name}` : ""}
          </p>
        </div>
      </div>

      <form className="panel" onSubmit={submitReview}>
        {error && <p className="notice notice-error">{error}</p>}

        <div className="star-picker" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              className={n <= rating ? "on" : ""}
              onClick={() => setRating(n)}
            >
              ★
            </button>
          ))}
          <span className="muted">{LABELS[rating]}</span>
        </div>

        <label className="field" style={{ marginTop: 16 }}>
          Your review (optional)
          <textarea
            rows={4}
            placeholder="How was the driver, car and ride?"
            value={review}
            onChange={(e) => setReview(e.target.value)}
          />
        </label>

        <div className="btn-row" style={{ marginTop: 16 }}>
          <button className="btn btn-primary" disabled={busy}>
            Submit rating
          </button>
          <Link to="/booking-history" className="btn btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

export default RatingPage;
