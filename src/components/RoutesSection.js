import React, { useState } from "react";
import "../styles/routes.css";
import locations from "../data/locations";
import { calculateDistance } from "../utils/distance";

function RoutesSection() {
  const base = "Thuraiyur";

  const BASE_KM = 110;
  const pricePerKm = 14;

  const places = [
    "Chennai",
    "Madurai",
    "Coimbatore",
    "Trichy",
    "Salem",
    "Erode",
    "Ooty",
    "Kodaikanal",
    "Bangalore",
    "Mysore",
    "Hyderabad",
    "Tirupati",
    "Kochi",
    "Munnar",
    "Goa",
  ];

  const [search, setSearch] = useState("");

  const calculateFareDetails = (actualDistance) => {
    const roundedDistance = Math.round(actualDistance);

    const baseKm = BASE_KM;
    const extraKm =
      roundedDistance > BASE_KM ? roundedDistance - BASE_KM : 0;

    const billingKm = baseKm + extraKm;

    const baseFare = baseKm * pricePerKm;
    const extraFare = extraKm * pricePerKm;

    const totalFare = baseFare + extraFare;

    return {
      actualKm: roundedDistance,
      baseKm,
      extraKm,
      billingKm,
      baseFare,
      extraFare,
      totalFare,
    };
  };

  const filteredPlaces = places.filter((place) =>
    place.toLowerCase().includes(search.toLowerCase())
  );

  const handleRouteClick = (place) => {
    const fromLoc = locations.find((l) => l.name === base);
    const toLoc = locations.find((l) => l.name === place);

    if (!fromLoc || !toLoc) {
      alert("Location not found");
      return;
    }

    let distance = calculateDistance(
      fromLoc.lat,
      fromLoc.lng,
      toLoc.lat,
      toLoc.lng
    );

    distance = distance * 1.2;

    const fareDetails = calculateFareDetails(distance);

    const roundTripFare =
      fareDetails.billingKm * 2 * pricePerKm - 1;

    const bookingData = {
      pickupLocation: base,
      dropLocation: place,

      actualDistance: fareDetails.actualKm,
      distance: fareDetails.billingKm,

      baseKm: fareDetails.baseKm,
      extraKm: fareDetails.extraKm,

      baseFare: fareDetails.baseFare,
      extraFare: fareDetails.extraFare,

      estimatedFare: fareDetails.totalFare,
      roundTripFare: roundTripFare,
    };

    localStorage.setItem("bookingData", JSON.stringify(bookingData));

    document.getElementById("booking")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  return (
    <div className="routes-section">
      <div className="routes-header">
        <h2>🚖 YRD Taxi Outstation Routes</h2>

        <p>Safe & Comfortable Cab Service from Thuraiyur</p>

        <input
          type="text"
          placeholder="Search Route..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="route-search"
        />
      </div>

      <div className="routes-grid">
        {filteredPlaces.map((place, i) => {
          const fromLoc = locations.find((l) => l.name === base);
          const toLoc = locations.find((l) => l.name === place);

          if (!fromLoc || !toLoc) return null;

          let distance = calculateDistance(
            fromLoc.lat,
            fromLoc.lng,
            toLoc.lat,
            toLoc.lng
          );

          distance = distance * 1.2;

          const fareDetails = calculateFareDetails(distance);

          return (
            <div
              className="route-card"
              key={i}
              onClick={() => handleRouteClick(place)}
            >
              <div className="route-top">
                <h3>
                  {base} ➜ {place}
                </h3>
              </div>

              <div className="route-details">
                <p>📍 Actual Distance: {fareDetails.actualKm} KM</p>

                <p>✅ Billing KM: {fareDetails.billingKm} KM</p>

                <p>💰 Fare: ₹{fareDetails.totalFare}</p>

                <p>🚕 One Way / Round Trip Available</p>
              </div>

              <button className="book-route-btn">Book Now</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default RoutesSection;