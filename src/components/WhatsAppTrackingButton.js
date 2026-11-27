import React from "react";

function WhatsAppTrackingButton({
  driverPhone,
  driverName,
  bookingId,
  pickup,
  drop,
}) {
  const openWhatsApp = () => {
    const message =
  `🚖 YRD TAXI\n\n` +
  `Hi ${driverName},\n` +
  `I am your customer.\n\n` +
  `Booking ID: ${bookingId}\n` +
  `Pickup: ${pickup}\n` +
  `Drop: ${drop}\n\n` +
  `Please confirm your current location and arrival time.`;

    const url = `https://wa.me/91${driverPhone}?text=${encodeURIComponent(
      message
    )}`;

    window.open(url, "_blank");
  };

  return (
    <button className="tracking-btn" onClick={openWhatsApp}>
      📍 Track Driver on WhatsApp
    </button>
  );
}

export default WhatsAppTrackingButton;