require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const authRoutes = require("./routes/auth");
const requestRoutes = require("./routes/requests");

const app = express();
const PORT = process.env.PORT || 5001;
const MONGODB_URI = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET;

// Log the method and URL of every request, e.g. "2026-12-20T10:00:00.000Z GET /api/requests"
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
});

app.use(cors()); // lets the React front end (another port) call this API
app.use(express.json());

// Health check: is the server up, and is the database connected?
app.get("/api/health", (req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  res.json({ status: "ok", database: states[mongoose.connection.readyState] || "unknown" });
});

app.use("/api/auth", authRoutes);       // POST register, POST login, GET me
app.use("/api/requests", requestRoutes); // POST, GET, GET/:id, PUT/:id, DELETE/:id, GET stats/pending-by-category

// Any URL that matched no route above
app.use((req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` });
});

// Anything that threw an error (for example, a request body that is not valid JSON)
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "The request body is not valid JSON." });
  }
  console.error("Unexpected error:", err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

// Check required settings, connect to MongoDB, then start listening
async function start() {
  if (!MONGODB_URI) {
    console.error("MONGODB_URI is missing. Copy .env.example to .env and fill it in.");
    process.exit(1);
  }
  if (!JWT_SECRET) {
    console.error("JWT_SECRET is missing. Copy .env.example to .env and fill it in.");
    process.exit(1);
  }
  try {
    await mongoose.connect(MONGODB_URI);
    console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);
    app.listen(PORT, () => console.log(`Fee Concession API running on http://localhost:${PORT}`));
  } catch (err) {
    console.error("Could not connect to MongoDB:", err.message);
    process.exit(1);
  }
}

start();
