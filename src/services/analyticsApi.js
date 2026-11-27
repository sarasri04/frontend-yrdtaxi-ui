import axios from "axios";

const API_URL = "http://localhost:8081/api/analytics";

export const getAnalytics = async () => {
  const response = await axios.get(`${API_URL}/dashboard`);
  return response.data;
};