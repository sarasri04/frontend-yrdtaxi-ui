// Helpers for showing trips to drivers.
// Generic formatters live in ./booking.js and are re-exported here.
export { formatDateTime, formatMoney, whatsappNumber } from "./booking";

// Trips the driver still has work to do on.
export const ACTIVE_STATUSES = ["DRIVER_ASSIGNED", "ACCEPTED", "DRIVER_REACHED", "STARTED"];

export const isActiveTrip = (b) => ACTIVE_STATUSES.includes(b.status);

export const STATUS_LABELS = {
  REQUESTED: "Waiting for driver",
  DRIVER_ASSIGNED: "New trip — accept or reject",
  ACCEPTED: "Accepted — go to pickup",
  DRIVER_REACHED: "At pickup — enter OTP",
  STARTED: "Ride in progress",
  COMPLETED: "Completed",
  PAID: "Completed & paid",
  CANCELLED: "Cancelled",
};

export const statusLabel = (status) => STATUS_LABELS[status] || status || "-";

// What the driver earns for a trip: fare without tolls (same rule as the backend).
export const driverShare = (b) =>
  Math.max(0, Number(b.totalFare || 0) - Number(b.tollFees || 0));
