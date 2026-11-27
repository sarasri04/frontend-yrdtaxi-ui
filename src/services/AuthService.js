import axios from "axios";

const API = "http://localhost:8081/api/auth";

export const register = (data) => {
  return axios.post(`${API}/register`, data);
};

export const login = (data) => {
  return axios.post(`${API}/login`, data);
};

export const getToken = () => {
  return localStorage.getItem("token");
};