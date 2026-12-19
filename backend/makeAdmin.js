// Turns an existing account into an admin.  Usage:  node makeAdmin.js someone@example.com
// (Register the account on the website first, run this, then log in again to get a new token.)
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");

async function main() {
  const email = (process.argv[2] || "").toLowerCase().trim();
  if (!email) {
    console.error("Usage: node makeAdmin.js someone@example.com");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const user = await User.findOneAndUpdate({ email }, { role: "admin" }, { returnDocument: "after" });
  if (!user) {
    console.error(`No account found for ${email}. Register it on the website first.`);
  } else {
    console.log(`${user.name} (${user.email}) is now an admin. Log in again to get a new token.`);
  }
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
