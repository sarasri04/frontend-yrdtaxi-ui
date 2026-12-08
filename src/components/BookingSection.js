import React, { useState, useEffect } from "react";
import "../styles/booking.css";
import taxiImg from "../assets/images/taxi.png";
import locations from "../data/locations";
import { calculateDistance } from "../utils/distance";
import { Link, useNavigate } from "react-router-dom";

import { createBooking } from "../services/bookingApi";
import { getRole, getUser, isLoggedIn } from "../services/auth";

// A logged-in customer always books with their account email, so the booking
// shows up in their own My Bookings / Invoices (the backend enforces this too).
const accountEmail = () =>
  isLoggedIn() && getRole() === "CUSTOMER" ? getUser()?.email || "" : "";




function BookingSection() {
  const BASE_KM = 110;

  const [tripType, setTripType] = useState("ONEWAY");
  const [showSummary, setShowSummary] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [filtered, setFiltered] = useState([]);
  const [activeInput, setActiveInput] = useState("");
  const [showTrackCab, setShowTrackCab] = useState(false);
  const navigate = useNavigate();
const [loading, setLoading] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const drivers = [
  {
    name: "D.Aravindh",
    phone: "9047184320",
    cabNumber: "TN48-BU-0019",
    lat: 10.7905,
    lng: 78.7047,
  },
  {
    name: "S.Kavin",
    phone: "8610212732",
    cabNumber: "TN48-CX-7942",
    lat: 10.7905,
    lng: 78.7047,
  },
  {
    name: "J.Kishore",
    phone: "9384550620",
    cabNumber: "TN48-CX-5027",
    lat: 10.7905,
    lng: 78.7047,
  },
  {
    name: "D.Nithish",
    phone: "6379129637",
    cabNumber: "TN48-BU-6856",
    lat: 10.7905,
    lng: 78.7047,
  },
  {
    name: "V.Dhanush",
    phone: "9080884069",
    cabNumber: "TN48-CX-7341",
    lat: 10.7905,
    lng: 78.7047,
  },
  {
    name: "D.Hari",
    phone: "9345801167",
    cabNumber: "TN48-BU-3902",
    lat: 10.7905,
    lng: 78.7047,
  },
  {
    name: "S.Kajenthiran",
    phone: "9080230908",
    cabNumber: "TN48-BY-9408",
    lat: 10.7905,
    lng: 78.7047,
  },
  {
    name: "S.Soundar",
    phone: "9159846330",
    cabNumber: "TN48-CX-7272",
    lat: 10.7905,
    lng: 78.7047,
  },
  {
    name: "R.Ajith",
    phone: "8807720043",
    cabNumber: "TN48-BU-7171",
    lat: 10.7905,
    lng: 78.7047,
  },
  {
    name: "K.Harish",
    phone: "7548814088",
    cabNumber: "TN48-BU-7008",
    lat: 10.7905,
    lng: 78.7047,
  },




];



  const [booking, setBooking] = useState({
    pickupLocation: "",
    dropLocation: "",
    fullname: "",
    mobile: "",
    email: accountEmail(),
    pickupDate: "",
    pickupTime: "",
    returnDate: "",
    carType: "SWIFT",
    distance: 0,
    tollFees: 0,
  });

  const pricePerKm = {
    ONEWAY: { SWIFT: 15, DIZRE: 17, SUV: 20, ERTIGA: 22 },
    ROUND: { SWIFT: 14, DIZRE: 16, SUV: 19, ERTIGA: 21 },
  };

function calculateDays(start, end) {

  if (!start || !end) {
    return 1;
  }

  const startDate =
    new Date(`${start}T00:00:00`);

  const endDate =
    new Date(`${end}T00:00:00`);

  const diff =
    Math.round(
      (endDate - startDate) /
      (1000 * 60 * 60 * 24)
    );

  return Math.max(
    1,
    diff
  );
}

  const rate = pricePerKm[tripType][booking.carType];

const actualKm = Math.ceil(
  Math.max(0, Number(booking.distance || 0))
);

const days =
  tripType === "ROUND" && booking.returnDate
    ? calculateDays(
        booking.pickupDate,
        booking.returnDate
      )
    : 1;

const toll = Math.max(
  0,
  Number(booking.tollFees || 0)
);

let baseFare = 0;
let driverBata = 0;
let total = 0;
let extraKm = 0;
let billingKm = 0;
let finalKm = 0;




// ============================================================
// ONE WAY
// ============================================================

if (tripType === "ONEWAY") {
  billingKm = Math.max(actualKm, BASE_KM);
  finalKm = billingKm;

  extraKm = Math.max(0, actualKm - BASE_KM);

  baseFare = billingKm * rate;

  // Driver bata rule:
  // 0–100 km = ₹0
  // Above 100 km = ₹550
  driverBata = actualKm > 100 ? 550 : 0;

  total = baseFare + driverBata + toll;
}





// ============================================================
// ROUND TRIP
// ============================================================

if (tripType === "ROUND") {

  // ----------------------------------------------------------
  // SHORT ROUND TRIP
  // ----------------------------------------------------------

  if (actualKm < 75) {

    /*
     * Short round-trip rule:
     *
     * Minimum one-way billing = 110 KM
     * One-way rate
     * + ₹600
     * No Driver Bata
     */

    billingKm = BASE_KM;

    finalKm = BASE_KM;

    baseFare =
      BASE_KM * rate;

    driverBata = 0;

    total =
      baseFare
      + 600
      + toll;
  }

  // ----------------------------------------------------------
  // NORMAL ROUND TRIP
  // ----------------------------------------------------------

  else {

    /*
     * Example:
     *
     * Actual = 340 KM
     *
     * Round = 340 × 2
     *        = 680 KM
     */

    finalKm =
      actualKm * 2;

    billingKm =
      finalKm;

    baseFare =
      finalKm * rate;

    driverBata =
      days * 550;

    total =
      baseFare
      + driverBata
      + toll;
  }
}


  function handleChange(e) {
    setBooking({
      ...booking,
      [e.target.name]: e.target.value,
    });
  }

  function selectCar(type) {
    setBooking({
      ...booking,
      carType: type,
    });
  }

  useEffect(() => {
    const data = localStorage.getItem("bookingData");

    if (data) {
      const parsed = JSON.parse(data);

      setBooking((prev) => ({
        ...prev,
        pickupLocation: parsed.pickupLocation || "",
        dropLocation: parsed.dropLocation || "",
        distance: parsed.actualDistance || parsed.distance || 0,
      }));

      localStorage.removeItem("bookingData");
    }
  }, []);

  useEffect(() => {
    const handleCarSelect = (e) => {
      setBooking((prev) => ({
        ...prev,
        carType: e.detail.name,
      }));
    };

    window.addEventListener("selectCar", handleCarSelect);

    return () => window.removeEventListener("selectCar", handleCarSelect);
  }, []);

  useEffect(() => {
    const handleBookingSelect = (e) => {
      const { carType, tripType } = e.detail;

      setBooking((prev) => ({
        ...prev,
        carType,
      }));

      setTripType(tripType);
    };

    window.addEventListener("selectBooking", handleBookingSelect);

    return () =>
      window.removeEventListener("selectBooking", handleBookingSelect);
  }, []);

  const getLocationData = (name) =>
    locations.find((l) => l.name.toLowerCase() === name.toLowerCase());

  const handleAutoDistance = () => {
    const from = getLocationData(booking.pickupLocation);
    const to = getLocationData(booking.dropLocation);

    if (from && to) {
      let dist = calculateDistance(from.lat, from.lng, to.lat, to.lng);
      dist = dist * 1.2;

      setBooking((prev) => ({
        ...prev,
        distance: Math.round(dist),
      }));
    } else {
      alert("Invalid locations");
    }
  };

const showTollMessage = (tollFees) => {
const toll = Number(tollFees || 0);

if (toll > 0) {
alert(
`YRD TAXI - Toll Charges\n\n` +
`Toll fees: ₹${toll.toFixed(2)}\n\n` +
`Note: Toll charges are EXTRA and will be added to your trip fare.`
);
}
};




  const handleSearch = (value, type) => {
    setActiveInput(type);

    setBooking((prev) => ({
      ...prev,
      [`${type}Location`]: value,
    }));

    if (value.length > 0) {
      const result = locations.filter((loc) =>
        loc.name.toLowerCase().includes(value.toLowerCase())
      );
      setFiltered(result);
    } else {
      setFiltered([]);
    }
  };

  const handleGetEstimation = () => {
    if (!booking.pickupLocation || !booking.dropLocation) {
      alert("Please enter pickup and drop location");
      return;
    }

    if (!booking.fullname || !booking.mobile) {
      alert("Please enter full name and mobile number");
      return;
    }

    if (!booking.pickupDate || !booking.pickupTime) {
      alert("Please select pickup date and time");
      return;
    }

    if (tripType === "ROUND" && !booking.returnDate) {
      alert("Please select return date");
      return;
    }

    if (actualKm <= 0) {
      alert("Please calculate or enter distance");
      return;
    }

    setShowSummary(true);
  
    setBookingConfirmed(false);
  };

  const ADMIN_WHATSAPP = "917667527777";
const DRIVER_WHATSAPP = "919047184320";

const handleConfirmBooking = () => {
  const driver =
    selectedDriver ||
    booking.driver ||
    booking.assignedDriver;

  const driverName =
    driver?.name ||
    "Driver will be assigned";

  const driverPhone =
    driver?.phone ||
    "";

  const driverCab =
    driver?.cabNumber ||
    "Not assigned";

  const actualKm = Math.ceil(
    Math.max(
      0,
      Number(
        booking.distance || 0
      )
    )
  );

  const roundTripKm =
    tripType === "ROUND"
      ? actualKm * 2
      : actualKm;

  const distanceText =
    tripType === "ROUND"
      ? `${actualKm} KM one-way / ${roundTripKm} KM round-trip`
      : `${actualKm} KM`;

  const message = `
YRD TAXI BOOKING CONFIRMED

Booking ID: ${
    booking.id ||
    booking.bookingId ||
    "-"
  }

Customer: ${
    booking.fullname ||
    booking.customerName ||
    "-"
  }

Mobile: ${
    booking.mobile ||
    booking.customerPhone ||
    "-"
  }

Pickup: ${
    booking.pickupLocation ||
    "-"
  }

Drop: ${
    booking.dropLocation ||
    "-"
  }

Trip Type: ${
    tripType
  }

Cab: ${
    booking.carType ||
    booking.cabType ||
    "-"
  }

Distance: ${
    distanceText
  }

Base Fare: ₹${
    Number(
      booking.baseFare || 0
    )
  }

Driver Bata: ₹${
    Number(
      booking.driverBata || 0
    )
  }

Toll: ₹${
    Number(
      booking.tollFees || 0
    )
  }

TOTAL FARE: ₹${
    Number(
      booking.totalFare || 0
    )
  }

ASSIGNED DRIVER

Driver: ${
    driverName
  }

Driver Phone: ${
    driverPhone ||
    "Not available"
  }

Cab Number: ${
    driverCab
  }

Thank you for choosing YRD TAXI.
VALGA VALAMUDAN
TRUSTED RIDES
`;

  // ==========================================
  // ADMIN WHATSAPP
  // ==========================================
  
const openWhatsApp = (phone, message) => {
  const cleanPhone = String(phone || "").replace(/\D/g, "");

  if (!cleanPhone) {
    alert("Driver WhatsApp number is not available.");
    return;
  }

  const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    message
  )}`;

  window.open(url, "_blank", "noopener,noreferrer");
};




  const ADMIN_WHATSAPP =
    "917667527777";

  const adminUrl =
    `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
      message
    )}`;

  window.open(
    adminUrl,
    "_blank"
  );

  // ==========================================
  // DRIVER WHATSAPP
  // ==========================================

  if (driverPhone) {
    setTimeout(() => {
      openWhatsApp(
        driverPhone,
        `
YRD TAXI DRIVER ASSIGNMENT

Booking ID: ${
          booking.id ||
          booking.bookingId ||
          "-"
        }

Customer: ${
          booking.fullname ||
          booking.customerName ||
          "-"
        }

Pickup: ${
          booking.pickupLocation ||
          "-"
        }

Drop: ${
          booking.dropLocation ||
          "-"
        }

Trip Type: ${
          tripType
        }

Distance: ${
          distanceText
        }

Cab: ${
          booking.carType ||
          booking.cabType ||
          "-"
        }

Please accept and proceed with the YRD TAXI booking.

VALGA VALAMUDAN
YRD TAXI
TRUSTED RIDES
`
      );
    }, 1000);
  }

  setBookingConfirmed(true);
  setShowTrackCab(true);
};


const normalizeDriver = (driver) => {
  if (!driver) {
    return null;
  }

  return {
    id:
      driver.id ??
      driver.driverId ??
      null,

    name:
      driver.name ??
      driver.driverName ??
      driver.fullName ??
      "Driver",

    phone:
      driver.phone ??
      driver.mobile ??
      driver.mobileNumber ??
      driver.phoneNumber ??
      "",

    cabNumber:
      driver.cabNumber ??
      driver.vehicleNumber ??
      driver.vehicleNo ??
      driver.registrationNumber ??
      "Not assigned",

    cabType:
      driver.cabType ??
      driver.vehicleType ??
      booking.carType ??
      "",

    lat:
      Number(
        driver.lat ??
        driver.latitude ??
        0
      ),

    lng:
      Number(
        driver.lng ??
        driver.longitude ??
        0
      ),

    online:
      driver.online ??
      true,

    available:
      driver.available ??
      true,
  };
};
 
const handlePayNow = async () => {
  try {
    setLoading(true);

    const actualKm = Math.ceil(
      Math.max(
        0,
        Number(booking.distance || 0)
      )
    );

    if (!booking.pickupLocation) {
      alert("Please select pickup location.");
      return;
    }

    if (!booking.dropLocation) {
      alert("Please select drop location.");
      return;
    }

    if (!booking.fullname?.trim()) {
      alert("Please enter customer name.");
      return;
    }

    if (!booking.mobile?.trim()) {
      alert("Please enter mobile number.");
      return;
    }

    if (!booking.pickupDate) {
      alert("Please select pickup date.");
      return;
    }

    if (!booking.pickupTime) {
      alert("Please select pickup time.");
      return;
    }

    if (
      tripType === "ROUND" &&
      !booking.returnDate
    ) {
      alert("Please select return date.");
      return;
    }

    if (actualKm <= 0) {
      alert(
        "Distance is not available. Please calculate distance first."
      );
      return;
    }

    // =====================================================
    // IMPORTANT:
    // Send original one-way distance only.
    // Backend calculates final fare.
    // =====================================================

    const bookingRequest = {
      pickupLocation:
        booking.pickupLocation,

      dropLocation:
        booking.dropLocation,

      customerName:
        booking.fullname.trim(),

      customerPhone:
        booking.mobile.trim(),

      customerEmail:
        booking.email?.trim() || "",

      pickupDate: booking.pickupDate,

pickupTime: `${booking.pickupDate}T${booking.pickupTime}:00`,

      returnDate:
        tripType === "ROUND"
          ? booking.returnDate
          : null,

      tripType:
        tripType,

      cabType:
        booking.carType,

      distance:
        actualKm,

      tollFees:
        Number(booking.tollFees || 0),

      status:
        "REQUESTED",

      paid:
        false,
    };

    console.log(
      "Creating booking:",
      bookingRequest
    );

    // =====================================================
    // CREATE BOOKING
    // =====================================================

    const response = await createBooking(
      bookingRequest
    );

    console.log(
      "Backend booking response:",
      response
    );

    if (!response) {
      throw new Error(
        "Backend returned empty booking response."
      );
    }

    // =====================================================
    // BACKEND BOOKING ID
    // =====================================================

    const backendBookingId =
      response.id ??
      response.bookingId;

    if (!backendBookingId) {
      throw new Error(
        "Booking ID was not returned by backend."
      );
    }

    // =====================================================
    // GET BACKEND-ASSIGNED DRIVER
    // =====================================================

    const backendDriver =
      response.driver ??
      response.assignedDriver ??
      response.driverDetails ??
      null;

    const assignedDriver =
      normalizeDriver(
        backendDriver
      );

    console.log(
      "Backend assigned driver:",
      assignedDriver
    );

    if (!assignedDriver) {
      console.warn(
        "Backend did not return an assigned driver."
      );
    }

    // =====================================================
    // SAVE DRIVER IN STATE
    // =====================================================

    setSelectedDriver(
      assignedDriver
    );

    // =====================================================
    // USE BACKEND FARE
    // =====================================================

    const backendDistance =
      Number(
        response.distance ??
        actualKm
      );

    const backendBaseFare =
      Number(
        response.baseFare ?? 0
      );

    const backendDriverBata =
      Number(
        response.driverBata ?? 0
      );

    const backendTollFees =
      Number(
        response.tollFees ??
        booking.tollFees ??
        0
      );

    const backendTotalFare =
      Number(
        response.totalFare ?? 0
      );

    if (
      !backendTotalFare ||
      backendTotalFare <= 0
    ) {
      throw new Error(
        "Backend did not return a valid total fare."
      );
    }

    // =====================================================
    // BUILD PAYMENT BOOKING
    // =====================================================

    const paymentBooking = {
      ...booking,

      id:
        backendBookingId,

      bookingId:
        backendBookingId,

      backendBookingId:
        backendBookingId,

      pickupLocation:
        response.pickupLocation ??
        booking.pickupLocation,

      dropLocation:
        response.dropLocation ??
        booking.dropLocation,

      customerName:
        response.customerName ??
        booking.fullname,

      customerPhone:
        response.customerPhone ??
        booking.mobile,

      customerEmail:
        response.customerEmail ??
        booking.email,

      pickupDate:
        response.pickupDate ??
        booking.pickupDate,

      pickupTime:
        response.pickupTime ??
        booking.pickupTime,

      returnDate:
        response.returnDate ??
        booking.returnDate,

      tripType:
        response.tripType ??
        tripType,

      cabType:
        response.cabType ??
        booking.carType,

      // Original one-way distance
      distance:
        backendDistance,

      baseFare:
        backendBaseFare,

      driverBata:
        backendDriverBata,

      tollFees:
        backendTollFees,

      totalFare:
        backendTotalFare,

      status:
        response.status ??
        "REQUESTED",

      paid:
        response.paid ??
        false,

      paymentStatus:
        "PENDING",

      // ===============================================
      // BACKEND DRIVER
      // ===============================================

      driver:
        assignedDriver,

      assignedDriver:
        assignedDriver,

      driverId:
        assignedDriver?.id ??
        null,

      driverName:
        assignedDriver?.name ??
        "",

      driverPhone:
        assignedDriver?.phone ??
        "",

      driverCabNumber:
        assignedDriver?.cabNumber ??
        "",

      driverLat:
        assignedDriver?.lat ??
        null,

      driverLng:
        assignedDriver?.lng ??
        null,
    };

    // =====================================================
    // SAVE LATEST BOOKING
    // =====================================================

    localStorage.setItem(
      "latestYrdBooking",
      JSON.stringify(
        paymentBooking
      )
    );

    // =====================================================
    // SAVE BOOKING HISTORY
    // =====================================================

    try {
      const existingBookings =
        JSON.parse(
          localStorage.getItem(
            "yrdBookings"
          ) || "[]"
        );

      const updatedBookings = [
        ...existingBookings.filter(
          (item) =>
            String(item.id) !==
            String(backendBookingId)
        ),
        paymentBooking,
      ];

      localStorage.setItem(
        "yrdBookings",
        JSON.stringify(
          updatedBookings
        )
      );
    } catch (historyError) {
      console.error(
        "Booking history save error:",
        historyError
      );
    }

    // =====================================================
    // CONFIRMATION
    // =====================================================

    setBookingConfirmed(true);

    setShowSummary(false);

    // =====================================================
    // GO TO PAYMENT
    // =====================================================

    navigate(
      "/payment",
      {
        state: {
          booking:
            paymentBooking,
        },
      }
    );
  } catch (error) {
    console.error(
      "Booking creation error:",
      error
    );

    alert(
      error.message ||
        "Unable to create booking."
    );
  } finally {
    setLoading(false);
  }
};


const handleTrackCab = () => {
  const driver = selectedDriver;

  if (!driver) {
    alert("Driver assignment is pending.");
    return;
  }

  const lat = Number(driver.lat);
  const lng = Number(driver.lng);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    (lat === 0 && lng === 0)
  ) {
    alert("Driver location is not available yet.");
    return;
  }

  window.open(
    `https://www.google.com/maps?q=${lat},${lng}`,
    "_blank",
    "noopener,noreferrer"
  );
};


   
 

  return (
    <section id="booking" className="main-container">
      <div className="left-panel">
        <div className="tabs">
          <button
            className={tripType === "ONEWAY" ? "active-tab" : ""}
            onClick={() => setTripType("ONEWAY")}
          >
            One Way
          </button>

          <button
            className={tripType === "ROUND" ? "active-tab" : ""}
            onClick={() => setTripType("ROUND")}
          >
            Round Trip
          </button>
        </div>

        <div className="form-card">
          <h3>Book Your Taxi</h3>

          <div className="form-field">
            <label>Pickup Location</label>
            <input
              placeholder="Pickup Location"
              value={booking.pickupLocation}
              onChange={(e) => handleSearch(e.target.value, "pickup")}
            />
          </div>

          <div className="form-field">
            <label>Drop Location</label>
            <input
              placeholder="Drop Location"
              value={booking.dropLocation}
              onChange={(e) => handleSearch(e.target.value, "drop")}
            />
          </div>

          {filtered.length > 0 && (
            <div className="suggestions">
              {filtered.map((loc, i) => (
                <div
                  key={i}
                  onClick={() => {
                    setBooking((prev) => ({
                      ...prev,
                      [`${activeInput}Location`]: loc.name,
                    }));
                    setFiltered([]);
                  }}
                >
                  📍 {loc.name}
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            className="book-route-btn"
            onClick={handleAutoDistance}
          >
            Calculate Distance
          </button>

          <div className="form-row">
            <div className="form-field">
              <label>Full Name</label>
              <input
                name="fullname"
                placeholder="Your name"
                value={booking.fullname}
                onChange={handleChange}
              />
            </div>

            <div className="form-field">
              <label>Mobile</label>
              <input
                name="mobile"
                placeholder="10-digit number"
                value={booking.mobile}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-field">
            <label>Email</label>
            <input
              name="email"
              type="email"
              placeholder="your@email.com"
              value={booking.email}
              readOnly={Boolean(accountEmail())}
              title={accountEmail() ? "Bookings are linked to your account email" : undefined}
              onChange={handleChange}
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label>Pickup Date</label>
              <input
                type="date"
                name="pickupDate"
                value={booking.pickupDate}
                onChange={handleChange}
              />
            </div>

            <div className="form-field">
              <label>Pickup Time</label>
              <input
                type="time"
                name="pickupTime"
                value={booking.pickupTime}
                onChange={handleChange}
              />
            </div>
          </div>

          {tripType === "ROUND" && (
            <div className="form-field">
              <label>Return Date</label>
              <input
                type="date"
                name="returnDate"
                value={booking.returnDate}
                onChange={handleChange}
              />
            </div>
          )}

          <div className="form-field">
            <label>Distance (km)</label>
            <input
              type="number"
              value={booking.distance}
              onChange={(e) =>
                setBooking({
                  ...booking,
                  distance: Math.max(parseFloat(e.target.value) || 0, 0),
                })
              }
            />
          </div>

          <div className="form-field">
            <label>Extra Toll Fees (₹)</label>
       <input
  type="number"
  min="0"
  value={booking.tollFees}
  onChange={(e) => {
    const toll = Math.max(0, Number(e.target.value) || 0);

    setBooking((prev) => ({
      ...prev,
      tollFees: toll,
    }));

    if (toll > 0) {
      showTollMessage(toll);
    }
  }}
/>

          </div>

          <label>Select Car Type</label>

          <div className="cars">
            {["SWIFT", "DIZRE", "SUV", "ERTIGA"].map((car) => (
              <div
                key={car}
                className={booking.carType === car ? "car active-car" : "car"}
                onClick={() => selectCar(car)}
              >
                🚗
                <br />
                {car}
              </div>
            ))}
          </div>

          {booking.distance > 0 && (
            <div className="fare">
              <div>Actual Distance: {actualKm} km</div>
              <div>Base KM: {BASE_KM} km</div>
              <div>Extra KM: {extraKm} km</div>
              <div>Billing KM: {billingKm} km</div>
              <div>Final KM: {finalKm} km</div>
              <div>Rate: ₹{rate}/km</div>
              <div>Base Fare: ₹{baseFare}</div>
              <div>Driver Bata: ₹{driverBata}</div>
              <div>Toll Fees: ₹{toll}</div>
              <hr />
              <b>Total: ₹{total}</b>
            </div>
          )}

          <button
            type="button"
            className="book-btn"
            onClick={handleGetEstimation}
          >
            Get Estimation
          </button>
        </div>

        {showSummary && (
          <div className="summary-container">
            <div className="summary-box">
              <h3>Booking Summary</h3>

              <p>
                <b>Trip Type</b>
                <span>{tripType}</span>
              </p>

              <p>
                <b>Car Type</b>
                <span>{booking.carType}</span>
              </p>

              <p>
                <b>Pickup</b>
                <span>{booking.pickupLocation}</span>
              </p>

              <p>
                <b>Drop</b>
                <span>{booking.dropLocation}</span>
              </p>

              <p>
                <b>Date & Time</b>
                <span>
                  {booking.pickupDate} {booking.pickupTime}
                  {tripType === "ROUND" && ` → ${booking.returnDate}`}
                </span>
              </p>
            </div>

            <div className="payment-box">
              <h3>Payment Details</h3>

              <p>
                <b>Base Fare</b>
                <span>₹ {baseFare}</span>
              </p>

              <p>
                <b>Driver Bata</b>
                <span>₹ {driverBata}</span>
              </p>

              <p>
  Toll Fees (Extra): ₹{Number(booking.tollFees || 0).toFixed(2)}
</p>

<p>
  <strong>Total Fare:</strong> ₹
  {(
    Number(baseFare || 0) +
    Number(driverBata || 0) +
    Number(booking.tollFees || 0)
  ).toFixed(2)}
</p>

              <h4>Total: ₹ {total}</h4>

             {!bookingConfirmed && (
  <button
    className="confirm-btn"
    onClick={handlePayNow}
    disabled={loading}
  >
    {loading
      ? "Creating Booking..."
      : "Confirm Booking & Continue to Payment"}
  </button>
)}


{bookingConfirmed && (
  <div className="success-box">
    <h3>✅ Booking Confirmed</h3>

    <p>Total Paid: ₹ {total}</p>

    <Link to="/invoice" className="invoice-btn">
      🧾 View Invoice
    </Link>

    <p>Booking sent to Admin WhatsApp</p>
    <p>Booking sent to Driver WhatsApp</p>

    <div className="driver-box">
      <h3>🚖 Driver Assigned</h3>

      {selectedDriver ? (
        <>
          <p>
            Driver: {selectedDriver.name || "Not available"}
          </p>

          <p>
            Mobile: {selectedDriver.phone || "Not available"}
          </p>

          <p>
            Cab No: {selectedDriver.cabNumber || "Not assigned"}
          </p>

          {selectedDriver.cabType && (
            <p>Cab Type: {selectedDriver.cabType}</p>
          )}

          <button
            type="button"
            className="track-btn"
            onClick={handleTrackCab}
          >
            🚖 Track Cab
          </button>
        </>
      ) : (
        <p>Driver assignment is pending.</p>
      )}
    </div>
  </div>
)}

   </div> 
   </div> 
  )} 
  </div>
    
 
      

      <div className="right-panel">
        <div className="right-content">
          <h2>
            Ride with <span>YRD TAXI</span>
          </h2>

          <p className="tagline">
            Trusted by thousands of passengers across Tamil Nadu for safe,
            on-time rides.
          </p>

          <div className="trust-list">
            <div className="trust-item">
              ✅ Transparent pricing — no hidden charges
            </div>
            <div className="trust-item">
              📍 GPS-tracked rides for your safety
            </div>
            <div className="trust-item">
              👨‍✈️ Background-verified, trained drivers
            </div>
            <div className="trust-item">🚗 SWIFT, DIZRE, SUV &amp; ERTIGA options</div>
            <div className="trust-item">📞 24/7 customer support</div>
            <div className="trust-item">🔄 One Way &amp; Round Trip available</div>
          </div>

          <div className="image-box">
            <img src={taxiImg} alt="YRD Taxi" className="taxi-img" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default BookingSection;
