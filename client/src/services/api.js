import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL || "http://localhost:5000/api",
  withCredentials: true,
});

// Request Interceptor: Auto-attach JWT Token from localStorage
API.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem("bakbak_user"));
  if (user && user.token) {
    config.headers.Authorization = `Bearer ${user.token}`;
  }
  return config;
});

export default API;
