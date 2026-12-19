const jwt = require("jsonwebtoken");

// Checks the "Authorization: Bearer <token>" header.
// If the token is valid, attaches the user's id, name and role to req.user and continues.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Please log in first." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, name: payload.name, role: payload.role || "user" };
    next();
  } catch {
    return res.status(401).json({ error: "Your session has expired. Please log in again." });
  }
}

// Use after requireAuth: only admins may continue
function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Only an admin can do this." });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
