const express = require("express");
const fs = require("fs");
const path = require("path");
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const { authenticate, requireAdmin } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const { keyword, category, location, listingType, sort } = req.query;
    const filter = {};
    if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
    if (location) filter.location = new RegExp(escapeRegex(location), "i");
    if (listingType) filter.listingType = listingType;
    if (keyword) {
      const term = escapeRegex(keyword);
      filter.$or = [
        { title: new RegExp(term, "i") },
        { description: new RegExp(term, "i") },
        { location: new RegExp(term, "i") },
        { category: new RegExp(term, "i") }
      ];
    }

    let sortOption = { createdAt: -1 };
    if (sort === "date-desc") sortOption = { date: -1 };
    if (sort === "date-asc") sortOption = { date: 1 };

    const items = await Item.find(filter).populate("postedBy", "name email").sort(sortOption);
    res.json({ count: items.length, items });
  } catch (error) {
    next(error);
  }
});

router.get("/mine", authenticate, async (req, res, next) => {
  try {
    const items = await Item.find({ postedBy: req.user._id }).sort({ createdAt: -1 });
    res.json({ count: items.length, items });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate("postedBy", "name email");
    if (!item) return res.status(404).json({ message: "Item not found." });
    res.json({ item });
  } catch (error) {
    if (error.name === "CastError") return res.status(400).json({ message: "Invalid item ID." });
    next(error);
  }
});

router.post("/", authenticate, upload.single("image"), async (req, res, next) => {
  try {
    const { title, category, description, location, date, listingType } = req.body;
    if (!title || !category || !description || !location || !date || !listingType) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: "All item fields except image are required." });
    }
    if (!["lost", "found"].includes(listingType)) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: "listingType must be lost or found." });
    }
    const item = await Item.create({
      title, category, description, location, date, listingType,
      image: req.file ? `/uploads/${req.file.filename}` : "",
      postedBy: req.user._id
    });
    res.status(201).json({ message: "Item report created.", item });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    next(error);
  }
});

router.delete("/:id", authenticate, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found." });
    if (req.user.role !== "admin" && item.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only delete your own reports." });
    }
    if (item.image) {
      const filePath = path.join(__dirname, "..", item.image.replace(/^\/+/, ""));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    await Claim.deleteMany({ item: item._id });
    await item.deleteOne();
    res.json({ message: "Item deleted." });
  } catch (error) {
    if (error.name === "CastError") return res.status(400).json({ message: "Invalid item ID." });
    next(error);
  }
});

router.patch("/:id/status", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["open", "claimed", "resolved", "closed"].includes(status)) {
      return res.status(400).json({ message: "Invalid item status." });
    }
    const item = await Item.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ message: "Item not found." });
    res.json({ message: "Item status updated.", item });
  } catch (error) {
    if (error.name === "CastError") return res.status(400).json({ message: "Invalid item ID." });
    next(error);
  }
});

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = router;
