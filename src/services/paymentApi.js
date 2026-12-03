import { API_BASE } from "./auth";
import axios from "axios";

const API_URL = `${API_BASE}/api/payments`;

export const createPayment = async (paymentData) => {
  const response = await axios.post(API_URL, paymentData);
  return response.data;
};