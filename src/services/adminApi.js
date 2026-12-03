import { apiDelete, apiGet, apiPost, apiPut } from "./api";

// Admin API (all ADMIN-only on the backend).

export const getSummary = () => apiGet("/admin/summary", "Could not load the dashboard.");
export const getFleet = () => apiGet("/admin/fleet", "Could not load drivers and cars.");
export const getCustomers = () => apiGet("/admin/customers", "Could not load customers.");

export const getAllBookings = () => apiGet("/bookings", "Could not load bookings.");

export const assignBooking = (bookingId, driverId, vehicleId) =>
  apiPut(`/bookings/${bookingId}/assign`, { driverId, vehicleId }, "Could not assign driver and car.");

export const markConfirmationSent = (bookingId) =>
  apiPut(`/bookings/${bookingId}/confirmation-sent`, null, "Could not save confirmation status.");

export const cancelBooking = (bookingId) =>
  apiPut(`/bookings/${bookingId}/cancel`, null, "Could not cancel the booking.");

// Drivers: { name, phone, licenseNumber, accountEmail }
export const createDriver = (driver) => apiPost("/drivers", driver, "Could not add the driver.");
export const updateDriver = (id, driver) => apiPut(`/drivers/${id}`, driver, "Could not update the driver.");
export const deleteDriver = (id) => apiDelete(`/drivers/${id}`, "Could not delete the driver.");

// Cars: { vehicleNumber, cabType, vehicleStatus, brand, model, color, fuelType, seatCapacity, ... }
export const createVehicle = (car) => apiPost("/vehicles", car, "Could not add the car.");
export const updateVehicle = (id, car) => apiPut(`/vehicles/${id}`, car, "Could not update the car.");
export const deleteVehicle = (id) => apiDelete(`/vehicles/${id}`, "Could not delete the car.");

// Payments
export const getPayments = () => apiGet("/payments", "Could not load payments.");
export const getPendingBankTransfers = () =>
  apiGet("/payments/pending", "Could not load pending bank transfers.");
export const approveBankTransfer = (paymentId) =>
  apiPut(`/payments/${paymentId}/approve`, null, "Could not approve the payment.");
export const rejectBankTransfer = (paymentId) =>
  apiPut(`/payments/${paymentId}/reject`, null, "Could not reject the payment.");
// Record a cash / UPI payment collected for a completed trip.
export const recordPayment = (bookingId, amount, paymentMethod) =>
  apiPost("/payments", { bookingId, amount, paymentMethod }, "Could not record the payment.");
