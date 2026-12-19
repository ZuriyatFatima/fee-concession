const express = require("express");
const Request = require("../models/Request");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();
const { CATEGORIES, STATUS_FLOW } = Request;

// Is this text a valid MongoDB id (24 hex characters)?
const isValidId = (id) => /^[0-9a-fA-F]{24}$/.test(id);

// The id of the student who made a request
const ownerOf = (r) => String(r.user?._id ?? r.user);

// What we send to the front end for one request
function toDto(r) {
  return {
    id: r._id,
    userName: r.userName,
    title: r.title,
    category: r.category,
    amount: r.amount,
    details: r.details || "",
    status: r.status,
    createdAt: r.createdAt,
  };
}

// Field checks. Each returns an error message, or null if the value is fine.
function checkTitle(v) {
  return typeof v === "string" && v.trim().length >= 3 && v.trim().length <= 80 ? null : "Title must be 3 to 80 characters.";
}
function checkCategory(v) {
  return CATEGORIES.includes(v) ? null : `Category must be one of: ${CATEGORIES.join(", ")}.`;
}
function checkAmount(v) {
  return typeof v === "number" && Number.isFinite(v) && v >= 1 && v <= 10000000
    ? null
    : "Amount must be a number from 1 to 10,000,000.";
}
function checkDetails(v) {
  return typeof v === "string" && v.length <= 500 ? null : "Details must be 500 characters or less.";
}

// POST /api/requests  (student only) — a student creates a request. Admins review requests, they do not send them.
router.post("/", requireAuth, async (req, res) => {
  if (req.user.role === "admin") {
    return res.status(403).json({ error: "Admins review requests. Only students can send them." });
  }
  const { title, category, amount, details = "" } = req.body || {};
  const problem = checkTitle(title) || checkCategory(category) || checkAmount(amount) || checkDetails(details);
  if (problem) return res.status(400).json({ error: problem });

  try {
    const created = await Request.create({
      userName: req.user.name,
      title: title.trim(),
      category,
      amount,
      details,
      user: req.user.id,
    });
    res.status(201).json({ request: toDto(created) });
  } catch (err) {
    console.error("Create failed:", err);
    res.status(500).json({ error: "Could not save the request." });
  }
});

// GET /api/requests/stats/pending-by-category  (admin)
// AGGREGATION: how many requests are not yet completed (not "approved"), for each category
router.get("/stats/pending-by-category", requireAuth, requireAdmin, async (req, res) => {
  try {
    const rows = await Request.aggregate([
      { $match: { status: { $ne: "approved" } } },
      { $group: { _id: "$category", pending: { $sum: 1 } } },
      { $sort: { pending: -1 } },
    ]);
    res.json({ pendingByCategory: rows.map((r) => ({ category: r._id, pending: r.pending })) });
  } catch (err) {
    console.error("Stats failed:", err);
    res.status(500).json({ error: "Could not load the statistics." });
  }
});

// GET /api/requests  (login required) — a student sees only their own requests, an admin sees all. Optional ?status=
router.get("/", requireAuth, async (req, res) => {
  const { status } = req.query;
  if (status !== undefined && status !== "" && !STATUS_FLOW.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${STATUS_FLOW.join(", ")}.` });
  }
  const filter = {};
  if (req.user.role !== "admin") filter.user = req.user.id;
  if (status) filter.status = status;

  try {
    const requests = await Request.find(filter).sort({ createdAt: -1 });
    res.json({ requests: requests.map(toDto) });
  } catch (err) {
    console.error("List failed:", err);
    res.status(500).json({ error: "Could not load the requests." });
  }
});

// GET /api/requests/:id  (login required) — one request; a student may only open their own
router.get("/:id", requireAuth, async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "That is not a valid request id." });
  try {
    const found = await Request.findById(req.params.id);
    if (!found) return res.status(404).json({ error: "Request not found." });
    if (req.user.role !== "admin" && ownerOf(found) !== req.user.id) {
      return res.status(403).json({ error: "You can only view your own requests." });
    }
    res.json({ request: toDto(found) });
  } catch (err) {
    console.error("Get failed:", err);
    res.status(500).json({ error: "Could not load the request." });
  }
});

// PUT /api/requests/:id  (admin) — edit fields and/or move the status one step forward
router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "That is not a valid request id." });
  const { title, category, amount, details, status } = req.body || {};
  if ([title, category, amount, details, status].every((v) => v === undefined)) {
    return res.status(400).json({ error: "Send at least one field to update." });
  }

  // Check everything first, so a bad value changes nothing
  const problem =
    (title !== undefined && checkTitle(title)) ||
    (category !== undefined && checkCategory(category)) ||
    (amount !== undefined && checkAmount(amount)) ||
    (details !== undefined && checkDetails(details));
  if (problem) return res.status(400).json({ error: problem });
  if (status !== undefined && !STATUS_FLOW.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${STATUS_FLOW.join(", ")}.` });
  }

  try {
    const found = await Request.findById(req.params.id);
    if (!found) return res.status(404).json({ error: "Request not found." });

    if (status !== undefined && status !== found.status) {
      const next = STATUS_FLOW[STATUS_FLOW.indexOf(found.status) + 1];
      if (status !== next) {
        return res.status(400).json({
          error: next
            ? `Status can only move in order. This request is "${found.status}", so the next step is "${next}".`
            : `This request is already "${found.status}", the last step.`,
        });
      }
      found.status = status;
    }
    if (title !== undefined) found.title = title.trim();
    if (category !== undefined) found.category = category;
    if (amount !== undefined) found.amount = amount;
    if (details !== undefined) found.details = details;

    await found.save();
    res.json({ request: toDto(found) });
  } catch (err) {
    console.error("Update failed:", err);
    res.status(500).json({ error: "Could not update the request." });
  }
});

// DELETE /api/requests/:id  (admin)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "That is not a valid request id." });
  try {
    const deleted = await Request.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Request not found." });
    res.json({ message: "Request deleted." });
  } catch (err) {
    console.error("Delete failed:", err);
    res.status(500).json({ error: "Could not delete the request." });
  }
});

module.exports = router;
