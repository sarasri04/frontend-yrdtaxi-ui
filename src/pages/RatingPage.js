import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

function RatingPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const booking = location.state?.booking;

  const [rating, setRating] = useState(5);
  const [review, setReview] = useState("");

  if (!booking) {
    return (
      <div className="rating-page">
        <h2>No booking selected.</h2>
      </div>
    );
  }

  const submitReview = async () => {
    try {
      const res = await fetch("http://localhost:8081/api/ratings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bookingId: booking.id,
          stars: Number(rating),
          review: review,
        }),
      });

      if (!res.ok) {
        const error = await res.text();
        alert(error);
        return;
      }

      alert("⭐ Thank you for your feedback!");

      navigate("/booking-history", {
        state: {
          phone: booking.customerPhone,
        },
      });
    } catch (error) {
      console.error(error);
      alert("Failed to submit rating.");
    }
  };

  return (
    <div className="rating-page">
      <h2>⭐ Rate Your Ride</h2>

      <h3>Booking #{booking.id}</h3>

      <p>
        <strong>Driver:</strong>{" "}
        {booking.driver ? booking.driver.name : "Not Assigned"}
      </p>

      <p>
        <strong>Trip:</strong>{" "}
        {booking.pickupLocation} → {booking.dropLocation}
      </p>

      <select
        value={rating}
        onChange={(e) => setRating(e.target.value)}
      >
        <option value="5">⭐⭐⭐⭐⭐</option>
        <option value="4">⭐⭐⭐⭐</option>
        <option value="3">⭐⭐⭐</option>
        <option value="2">⭐⭐</option>
        <option value="1">⭐</option>
      </select>

      <br /><br />

      <textarea
        placeholder="Write your review..."
        value={review}
        onChange={(e) => setReview(e.target.value)}
      />

      <br /><br />

      <button onClick={submitReview}>
        Submit Review
      </button>
    </div>
  );
}

export default RatingPage;