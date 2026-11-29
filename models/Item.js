const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  location: { type: String, required: true, trim: true, maxlength: 200 },
  date: { type: Date, required: true },
  listingType: { type: String, required: true, enum: ["lost", "found"] },
  image: { type: String, default: "" },
  status: { type: String, enum: ["open", "claimed", "resolved", "closed"], default: "open" },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

itemSchema.index({ title: "text", description: "text", location: "text", category: "text" });

module.exports = mongoose.model("Item", itemSchema);
