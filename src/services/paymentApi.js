import axios from "axios";

const API_URL = "http://localhost:8081/api/payments";

export const createPayment = async (paymentData) => {
  const response = await axios.post(API_URL, paymentData);
  return response.data;
};