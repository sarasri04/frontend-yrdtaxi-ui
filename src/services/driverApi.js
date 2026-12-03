import axios from "axios";
import { API_BASE, getErrorMessage } from "./auth";

// Driver API. The auth interceptor (auth.js) adds the Bearer token.
// The backend checks a DRIVER only reads/changes their own record and trips.

const api = (path) => `${API_BASE}/api${path}`;

const call = async (request, fallback) => {
  try {
    const res = await request();
    return res.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, fallback));
  }
};

// The logged-in driver's own record ({ id, name, phone, online, available, ... }).
// Created by the backend on first call.
export const getMyDriver = () =>
  call(() => axios.get(api("/drivers/me")), "Could not load your driver profile.");

export const getDriverTrips = (driverId) =>
  call(() => axios.get(api(`/drivers/${driverId}/bookings`)), "Could not load trips.");

export const getCompletedTrips = (driverId) =>
  call(
    () => axios.get(api(`/drivers/${driverId}/completed-trips`)),
    "Could not load completed trips."
  );

// { totalEarnings, todayEarnings, completedTrips, todayTrips, totalKm }
export const getDriverEarnings = (driverId) =>
  call(() => axios.get(api(`/drivers/${driverId}/earnings`)), "Could not load earnings.");

export const setDriverOnline = (driverId, online) =>
  call(
    () => axios.put(api(`/drivers/${driverId}/${online ? "online" : "offline"}`)),
    "Could not change online status."
  );

const tripAction = (bookingId, action, fallback, params) =>
  call(() => axios.put(api(`/bookings/${bookingId}/${action}`), null, { params }), fallback);

export const acceptTrip = (id) => tripAction(id, "driver-accept", "Could not accept the trip.");
export const rejectTrip = (id) => tripAction(id, "driver-reject", "Could not reject the trip.");
export const markReached = (id) => tripAction(id, "driver-reached", "Could not update the trip.");
export const verifyTripOtp = (id, otp) =>
  tripAction(id, "verify-otp", "Invalid OTP.", { otp });
export const startTrip = (id) => tripAction(id, "start", "Could not start the ride.");
export const completeTrip = (id) => tripAction(id, "complete", "Could not complete the ride.");
