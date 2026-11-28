require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Item = require("../models/Item");
const Claim = require("../models/Claim");

const sampleItems = [
  ["Black Dell Laptop", "Electronics", "Black Dell laptop with a blue university sticker.", "Main Library", "2026-11-20", "lost"],
  ["Silver Water Bottle", "Accessories", "Silver insulated bottle with a name label.", "Science Block", "2026-11-21", "found"],
  ["Student ID Card", "Identification", "College ID card ending in 4821.", "Canteen", "2026-11-22", "lost"],
  ["Blue Backpack", "Bags", "Blue backpack containing two notebooks.", "Bus Stop", "2026-11-23", "found"],
  ["Wireless Earbuds", "Electronics", "White wireless earbuds in a charging case.", "Seminar Hall", "2026-11-24", "lost"],
  ["Chemistry Textbook", "Books", "Organic chemistry textbook with handwritten notes.", "Block C", "2026-11-25", "found"],
  ["Brown Leather Wallet", "Accessories", "Brown wallet with three photo slots.", "Sports Ground", "2026-11-26", "lost"],
  ["Casio Calculator", "Stationery", "Scientific calculator marked with a small red dot.", "Exam Hall", "2026-11-26", "found"],
  ["Black Spectacles", "Accessories", "Black rectangular spectacles in a hard case.", "Auditorium", "2026-11-27", "lost"],
  ["Maroon Umbrella", "Accessories", "Foldable maroon umbrella with a black handle.", "Main Gate", "2026-11-27", "found"]
];

async function seed() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing.");
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([Claim.deleteMany({}), Item.deleteMany({}), User.deleteMany({})]);

  const password = await bcrypt.hash("Password123", 10);
  const admin = await User.create({
    name: "Portal Administrator", email: "admin@campus.edu", password, role: "admin"
  });
  const demoUser = await User.create({
    name: "Demo Student", email: "student@campus.edu", password, role: "user"
  });

  await Item.insertMany(sampleItems.map((item, index) => ({
    title: item[0],
    category: item[1],
    description: item[2],
    location: item[3],
    date: new Date(item[4]),
    listingType: item[5],
    postedBy: index % 2 === 0 ? demoUser._id : admin._id,
    status: "open"
  })));

  console.log("Seed complete:");
  console.log("Admin: admin@campus.edu / Password123");
  console.log("Student: student@campus.edu / Password123");
  console.log("10 sample items created.");
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
