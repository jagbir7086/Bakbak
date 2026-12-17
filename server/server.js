require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const initSocket = require("./socket");

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const messageRoutes = require("./routes/messages");

const app = express();
const server = http.createServer(app);

// 1. Array-based CORS handling (Local & Production cross-origin support)
const envOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

const ALLOWED_ORIGINS = [
  ...envOrigins,
  "http://localhost:5173",
  "http://localhost:3000",
];

const corsOptions = {
  origin: ALLOWED_ORIGINS,
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());

// Routes Mount
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);

// Health Check
app.get("/", (req, res) => {
  res.send("API is running...");
});

// 🔍 DEBUGGER: Unmatched Routes Logs (Keep this BELOW all valid route mounts)
app.use((req, res) => {
  console.log(`404 Fallback Triggered: ${req.method} ${req.originalUrl}`);
  res
    .status(404)
    .json({ message: `Route ${req.method} ${req.originalUrl} Not Found` });
});

// 2. Socket.io Config with CORS Options
const io = new Server(server, {
  cors: corsOptions,
  maxHttpBufferSize: 5e6,
});
const onlineUsers = new Map();
initSocket(io, onlineUsers);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Database connection failed:", err);
  });
