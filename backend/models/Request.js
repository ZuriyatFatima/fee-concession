const mongoose = require("mongoose");

// The fixed order a request moves through. It can only go one step forward at a time.
const STATUS_FLOW = ["submitted", "under_review", "approved"];
const CATEGORIES = ["financial_hardship", "merit", "sibling", "other"];

// The main record: one fee concession request made by one student.
// (The ID is MongoDB's _id, the date is createdAt.)
const requestSchema = new mongoose.Schema(
  {
    userName: { type: String, required: true, trim: true }, // name of the student who made the request
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 80 },
    category: { type: String, enum: CATEGORIES, required: true },
    amount: { type: Number, required: true, min: 1, max: 10000000 }, // fee concession asked for, in rupees
    details: { type: String, trim: true, maxlength: 500, default: "" },
    status: { type: String, enum: STATUS_FLOW, default: "submitted" },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const Request = mongoose.model("Request", requestSchema);
Request.STATUS_FLOW = STATUS_FLOW;
Request.CATEGORIES = CATEGORIES;

module.exports = Request;
