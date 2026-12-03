import { API_BASE } from "./auth";
import axios from "axios";

const API_URL = `${API_BASE}/api/bookings`;

export const createBooking = async (bookingData) => {
  try {
    const response = await axios.post(
      API_URL,
      bookingData,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    console.log(
      "Booking created successfully:",
      response.data
    );

    return response.data;

  } catch (error) {
    console.error(
      "Create booking API error:",
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.message ||
      error.response?.data ||
      "Failed to create booking"
    );
  }
};

