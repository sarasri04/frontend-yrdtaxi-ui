import axios from "axios";

const API = "http://localhost:8081/api/routes";

export const getRoutes = () => {
  return axios.get(API);
};

export const addRoute = (data) => {
  return axios.post(API, data);
};