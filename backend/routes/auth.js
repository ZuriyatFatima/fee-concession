const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Creates a signed token that proves who the user is (and their role), valid for 7 days
function makeToken(user) {
  return jwt.sign({ sub: user._id.toString(), name: user.name, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

const publicUser = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role });

// POST /api/auth/register  { name, email, password }  — always creates a normal "user" (student)
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body || {};

  if (typeof name !== "string" || name.trim().length < 2) {
    return res.status(400).json({ error: "Name must be at least 2 characters." });
  }
  if (typeof email !== "string" || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  if (typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." });
  }

  try {
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email, passwordHash });
    res.status(201).json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    console.error("Register failed:", err);
    res.status(500).json({ error: "Could not create the account. Please try again." });
  }
});

// POST /api/auth/login  { email, password }
router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    // Same message for "no such user" and "wrong password", so nobody can discover which emails exist
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Incorrect email or password." });
    }
    res.json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    console.error("Login failed:", err);
    res.status(500).json({ error: "Could not log in. Please try again." });
  }
});

// GET /api/auth/me  (needs a valid token) — who is logged in?
router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("name email role");
    if (!user) return res.status(404).json({ error: "User not found." });
    res.json({ user: publicUser(user) });
  } catch (err) {
    console.error("Me failed:", err);
    res.status(500).json({ error: "Could not load your account." });
  }
});

module.exports = router;
