require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Item = require("../models/Item");
const Claim = require("../models/Claim");

const items = [
  ["Black Laptop Charger", "Electronics", "65W charger with a small blue cable tie.", "Library", "lost"],
  ["Silver Key Set", "Keys", "Four keys on a green key ring.", "Main Gate", "lost"],
  ["Blue Notebook", "Books", "Notebook containing handwritten engineering notes.", "Block A Classroom", "lost"],
  ["Student ID Card", "Documents", "ID card found near the canteen.", "Canteen", "found"],
  ["Wireless Earbuds", "Electronics", "Black earbuds in a rectangular charging case.", "Sports Complex", "found"],
  ["Green Hoodie", "Clothing", "Green hoodie with a small university emblem.", "Auditorium", "lost"],
  ["Water Bottle", "Accessories", "Steel bottle with an orange sticker.", "Basketball Court", "found"],
  ["Calculus Textbook", "Books", "Calculus textbook found beside a desk.", "Library Reading Hall", "found"],
  ["Brown Wallet", "Accessories", "Brown wallet containing a library card.", "Bus Stop", "lost"],
  ["USB Flash Drive", "Electronics", "32 GB flash drive with a red cover.", "Computer Lab", "found"]
];

async function seed() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required.");
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany({}), Item.deleteMany({}), Claim.deleteMany({})]);

  const admin = await User.create({ name: "Portal Administrator", email: "admin@campus.edu", password: "admin123", role: "admin" });
  const student = await User.create({ name: "Demo Student", email: "student@campus.edu", password: "student123", role: "user" });

  const now = new Date();
  for (let index = 0; index < items.length; index++) {
    const [title, category, description, location, listingType] = items[index];
    const date = new Date(now);
    date.setDate(now.getDate() - index);
    await Item.create({
      title, category, description, location, listingType,
      date,
      postedBy: index % 2 ? student._id : admin._id
    });
  }

  console.log("Seed complete.");
  console.log("Admin: admin@campus.edu / admin123");
  console.log("Student: student@campus.edu / student123");
  await mongoose.disconnect();
}

seed().catch(async error => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
