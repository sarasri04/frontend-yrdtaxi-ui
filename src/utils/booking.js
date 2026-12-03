// Shared booking helpers: formatting, status labels/colours, and the
// WhatsApp booking-confirmation message.

export const COMPANY_PHONE_LABEL = "+91 78714 77770";

export const CAB_TYPES = ["SWIFT", "DZIRE", "SUV", "ERTIGA"];

const moneyFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export const formatMoney = (value) => moneyFormat.format(Number(value) || 0);

// "2026-12-03T09:30:00" -> "03 Dec 2026, 9:30 am"; date-only -> "03 Dec 2026".
export const formatDateTime = (value) => {
  if (!value) return "-";
  const hasTime = String(value).includes("T");
  const date = new Date(hasTime ? value : `${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(hasTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
};

// Digits only, with India's 91 prefix for 10-digit numbers. "" if not usable.
export const whatsappNumber = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return "";
};

export const whatsappLink = (phone, text) => {
  const number = whatsappNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : "";
};

// Admin / customer wording for each booking status.
export const STATUS_INFO = {
  REQUESTED: { label: "Needs driver", tone: "orange" },
  DRIVER_ASSIGNED: { label: "Driver assigned", tone: "blue" },
  ACCEPTED: { label: "Driver accepted", tone: "blue" },
  DRIVER_REACHED: { label: "Driver at pickup", tone: "blue" },
  STARTED: { label: "On trip", tone: "blue" },
  COMPLETED: { label: "Completed", tone: "green" },
  PAID: { label: "Completed & paid", tone: "green" },
  CANCELLED: { label: "Cancelled", tone: "red" },
};

export const statusInfo = (status) => STATUS_INFO[status] || { label: status || "-", tone: "grey" };

export const isActiveTripStatus = (status) =>
  ["DRIVER_ASSIGNED", "ACCEPTED", "DRIVER_REACHED", "STARTED"].includes(status);

export const isPaid = (b) => b?.paid === true;

const vehicleText = (v) => {
  if (!v) return "";
  const name = [v.color, v.brand, v.model].filter(Boolean).join(" ");
  return `${v.cabType || ""} ${v.vehicleNumber || ""}${name ? ` (${name})` : ""}`.trim();
};

export const carLabel = (b) => vehicleText(b?.vehicle);

// Text the admin sends to the customer on WhatsApp once driver + car are set.
export const buildConfirmationMessage = (b, siteOrigin = window.location.origin) => {
  const lines = [
    "🚖 *YRD TAXI — Booking Confirmed*",
    "",
    `Booking ID: #${b.id}`,
    `Name: ${b.customerName || "-"}`,
    `Pickup: ${b.pickupLocation || "-"}`,
    `Drop: ${b.dropLocation || "-"}`,
    `Pickup time: ${formatDateTime(b.pickupTime || b.pickupDate)}`,
  ];

  if (b.tripType === "ROUND") {
    lines.push(`Trip: Round trip${b.returnDate ? ` (return ${formatDateTime(b.returnDate)})` : ""}`);
  } else {
    lines.push("Trip: One way");
  }

  if (b.vehicle) lines.push(`Car: ${vehicleText(b.vehicle)}`);
  if (b.driver) lines.push(`Driver: ${b.driver.name}${b.driver.phone ? ` — ${b.driver.phone}` : ""}`);
  if (b.rideOtp) lines.push(`Ride OTP: *${b.rideOtp}* (share with the driver at pickup)`);

  lines.push(
    `Fare: ${formatMoney(b.totalFare)} — ${isPaid(b) ? "Paid ✅" : "Pay to driver / online after the trip"}`,
    "",
    `Track your booking: ${siteOrigin}/booking-history`,
    `Help: ${COMPANY_PHONE_LABEL}`,
    "",
    "Thank you for choosing YRD TAXI! 🙏"
  );

  return lines.join("\n");
};
