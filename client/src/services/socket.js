import { io } from "socket.io-client";

export const BACKEND_URL = (
  import.meta.env.VITE_BACKEND_URL || "http://localhost:5000"
)
  .replace(/\/api\/?$/, "")
  .replace(/\/$/, "");

export const socket = io(BACKEND_URL, {
  autoConnect: false, // User login hone ke baad connect karenge
  withCredentials: true,
});
