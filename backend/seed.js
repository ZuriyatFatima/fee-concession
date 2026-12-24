// Fills the database with demo students and requests, so the table, the status filter
// and the "Waiting for approval" tally have real-looking data to show.
//
//   node seed.js          add the demo data (safe to run again: it replaces its own old data first)
//   node seed.js --clear  remove the demo data only
//
// Only accounts whose email ends with @seed.feedesk.dev are touched.
// Your real accounts and requests are never changed or deleted.
//
// Every demo student logs in with the same password, shown when the script finishes.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("./models/User");
const Request = require("./models/Request");

const SEED_DOMAIN = "@seed.feedesk.dev";
const DEMO_PASSWORD = "Student@123"; // demo accounts only, never a real password

const NAMES = [
  "Ayesha Khan", "Hassan Raza", "Maryam Siddiqui", "Bilal Ahmed", "Fatima Noor",
  "Usman Tariq", "Hira Malik", "Ali Hamza", "Sana Iqbal", "Zain Abbas",
  "Rabia Aslam", "Daniyal Shah", "Mehwish Javed", "Hamza Qureshi", "Iqra Saleem",
];

// Realistic titles and amount ranges for each category.
const TEMPLATES = {
  financial_hardship: {
    titles: ["Father lost his job", "Family business closed", "Medical bills at home", "Fee installment difficulty"],
    details: "My family is facing financial difficulty this semester and cannot pay the full fee on time.",
    range: [15000, 60000],
  },
  merit: {
    titles: ["Merit concession, CGPA 3.8", "Dean's list concession", "Top of my section"],
    details: "I have kept a high CGPA and would like to be considered for the merit concession.",
    range: [10000, 40000],
  },
  sibling: {
    titles: ["Sibling studying here", "Brother in the same university", "Two sisters enrolled"],
    details: "My sibling is also enrolled at this university, so I am asking for the sibling concession.",
    range: [8000, 30000],
  },
  other: {
    titles: ["Late fee waiver", "Hostel fee adjustment", "Scholarship gap"],
    details: "I would like the accounts office to look at my case.",
    range: [3000, 20000],
  },
};

// A small seeded random generator, so every run gives the same demo data.
function makeRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// Builds the list of demo requests (pure data, no database needed).
function buildRequests(students, now = Date.now()) {
  const rand = makeRandom(2026);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const categories = Object.keys(TEMPLATES);
  const out = [];
  students.forEach((student, i) => {
    const count = 2 + (i % 2); // 2 or 3 requests each
    for (let k = 0; k < count; k++) {
      const category = categories[(i + k) % categories.length];
      const t = TEMPLATES[category];
      const [lo, hi] = t.range;
      const amount = Math.round((lo + rand() * (hi - lo)) / 500) * 500;
      const r = rand();
      const status = r < 0.4 ? "submitted" : r < 0.7 ? "under_review" : "approved";
      const daysAgo = Math.floor(rand() * 30);
      const createdAt = new Date(now - daysAgo * 86400000 - Math.floor(rand() * 86400000));
      out.push({
        userName: student.name,
        title: pick(t.titles),
        category,
        amount,
        details: t.details,
        status,
        user: student._id,
        createdAt,
        updatedAt: createdAt,
      });
    }
  });
  return out;
}

async function clearSeed() {
  const old = await User.find({ email: { $regex: `${SEED_DOMAIN.replace(/\./g, "\\.")}$` } }).select("_id");
  const ids = old.map((u) => u._id);
  const reqs = await Request.deleteMany({ user: { $in: ids } });
  const users = await User.deleteMany({ _id: { $in: ids } });
  return { users: users.deletedCount, requests: reqs.deletedCount };
}

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is missing. Check backend/.env");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const dbName = mongoose.connection.name;
  console.log(`Connected to database: ${dbName}`);

  const removed = await clearSeed();
  if (removed.users) console.log(`Removed old demo data: ${removed.users} students, ${removed.requests} requests`);

  if (process.argv.includes("--clear")) {
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const students = await User.insertMany(
    NAMES.map((name) => ({
      name,
      email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}${SEED_DOMAIN}`,
      passwordHash,
      role: "user",
    }))
  );
  // timestamps: false keeps the spread-out dates we set above
  const requests = await Request.insertMany(buildRequests(students), { timestamps: false });

  const by = (key) => requests.reduce((acc, r) => ((acc[r[key]] = (acc[r[key]] || 0) + 1), acc), {});
  console.log(`Added ${students.length} students and ${requests.length} requests`);
  console.log("By status:  ", by("status"));
  console.log("By category:", by("category"));
  console.log(`\nDemo student login: ${students[0].email}  /  ${DEMO_PASSWORD}`);
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { buildRequests, NAMES, SEED_DOMAIN };
