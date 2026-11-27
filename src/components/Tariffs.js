import React from "react";
import "../styles/tariffs.css";

import swift from "../assets/images/swift.png";
import suv from "../assets/images/suv.png";
import ertiga from "../assets/images/ertiga.png";
import dizre from "../assets/images/dizre.png";

function Tariffs() {

  const cars = [
    { name: "SWIFT", img: swift, oneway: 15, round: 14 },
    { name: "DIZRE", img: dizre, oneway: 17, round: 16 },
    { name: "SUV", img: suv, oneway: 20, round: 19 },
    { name: "ERTIGA", img: ertiga, oneway: 22, round: 21 }
  ];

   const handleBookNow = (car, tripType) => {
  window.dispatchEvent(
    new CustomEvent("selectBooking", {
      detail: {
        carType: car.name,
        tripType: tripType
      }
    })
  );

  document.getElementById("booking")?.scrollIntoView({
    behavior: "smooth",
  });
};


  return (
    <div id="tariff" className="tariffs-section">

      <h2 className="title">Our Tariffs</h2>
      <p className="title-subtitle">Transparent pricing — no hidden charges</p>

      <div className="tariff-grid">

        {cars.map((car, index) => (
          <div className="tariff-card" key={index}>

            <img src={car.img} alt={car.name} className="car-img" />

            <h3>{car.name}</h3>

            <p>🚗 One Way — ₹{car.oneway}/km</p>
            <p>🔄 Round Trip — ₹{car.round}/km</p>

            {/* ✅ FIXED BUTTON */}
            <button

              onClick={() => handleBookNow(car)}
            >
              Book Now
            </button>

            <div className="tariff-actions">
  <button
    className="tariff-book-btn"
    onClick={() => handleBookNow(car, "ONEWAY")}
  >
    One Way
  </button>

  <button
    className="tariff-book-btn"
    onClick={() => handleBookNow(car, "ROUND")}
  >
    Round Trip
  </button>
</div>

          </div>
        ))}

      </div>
    </div>
  );
}

export default Tariffs;
