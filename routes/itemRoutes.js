const router = require("express").Router();
const Item = require("../models/Item");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

// Public search/list endpoint
router.get("/", async (req, res, next) => {
  try {
    const { search, category, location, listingType, sort } = req.query;
    const filter = {};
    if (category) filter.category = new RegExp(category, "i");
    if (location) filter.location = new RegExp(location, "i");
    if (["lost", "found"].includes(listingType)) filter.listingType = listingType;
    if (search) {
      filter.$or = [
        { title: new RegExp(search, "i") },
        { description: new RegExp(search, "i") },
        { category: new RegExp(search, "i") },
        { location: new RegExp(search, "i") }
      ];
    }
    const sortOption = sort === "oldest" ? { date: 1, createdAt: 1 } :
      sort === "date-desc" ? { date: -1, createdAt: -1 } :
      { createdAt: -1 };
    const items = await Item.find(filter)
      .populate("postedBy", "name email")
      .sort(sortOption);
    res.json({ count: items.length, items });
  } catch (error) { next(error); }
});

router.get("/mine", protect, async (req, res, next) => {
  try {
    const items = await Item.find({ postedBy: req.user._id }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (error) { next(error); }
});

router.post("/", protect, upload.single("image"), async (req, res, next) => {
  try {
    const { title, category, description, location, date, listingType } = req.body;
    if (!title || !category || !description || !location || !date || !["lost", "found"].includes(listingType)) {
      return res.status(400).json({ message: "Please provide all required item details." });
    }
    const item = await Item.create({
      title, category, description, location, date, listingType,
      image: req.file ? `/uploads/${req.file.filename}` : "",
      postedBy: req.user._id
    });
    res.status(201).json({ message: "Item reported successfully.", item });
  } catch (error) { next(error); }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!require("mongoose").isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Item not found." });
    }
    const item = await Item.findById(req.params.id).populate("postedBy", "name email");
    if (!item) return res.status(404).json({ message: "Item not found." });
    res.json({ item });
  } catch (error) { next(error); }
});

router.delete("/:id", protect, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found." });
    if (String(item.postedBy) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ message: "You can delete only your own report." });
    }
    await item.deleteOne();
    res.json({ message: "Item deleted successfully." });
  } catch (error) { next(error); }
});

router.patch("/:id/status", protect, adminOnly, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["open", "claimed", "closed"].includes(status)) {
      return res.status(400).json({ message: "Invalid item status." });
    }
    const item = await Item.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!item) return res.status(404).json({ message: "Item not found." });
    res.json({ message: "Item status updated.", item });
  } catch (error) { next(error); }
});

module.exports = router;
