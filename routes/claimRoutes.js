const express = require("express");
const Claim = require("../models/Claim");
const Item = require("../models/Item");
const { authenticate, requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/:itemId", authenticate, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.itemId);
    if (!item) return res.status(404).json({ message: "Item not found." });
    if (!req.body.message || !String(req.body.message).trim()) {
      return res.status(400).json({ message: "Claim message is required." });
    }
    if (item.postedBy.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot claim an item you reported." });
    }
    const existing = await Claim.findOne({ item: item._id, claimedBy: req.user._id });
    if (existing) return res.status(409).json({ message: "You have already submitted a claim for this item." });

    const claim = await Claim.create({
      item: item._id,
      claimedBy: req.user._id,
      message: req.body.message
    });
    res.status(201).json({ message: "Claim submitted.", claim });
  } catch (error) {
    if (error.name === "CastError") return res.status(400).json({ message: "Invalid item ID." });
    next(error);
  }
});

router.get("/mine/list", authenticate, async (req, res, next) => {
  try {
    const claims = await Claim.find({ claimedBy: req.user._id })
      .populate("item")
      .sort({ createdAt: -1 });
    res.json({ count: claims.length, claims });
  } catch (error) {
    next(error);
  }
});

router.get("/", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const claims = await Claim.find()
      .populate("item")
      .populate("claimedBy", "name email")
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 });
    res.json({ count: claims.length, claims });
  } catch (error) {
    next(error);
  }
});

router.get("/stats", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const [items, users, claims] = await Promise.all([
      Item.countDocuments(),
      require("../models/User").countDocuments(),
      Claim.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
    ]);
    const claimCounts = { pending: 0, approved: 0, rejected: 0 };
    claims.forEach((entry) => { claimCounts[entry._id] = entry.count; });
    res.json({ items, users, claims: claimCounts });
  } catch (error) {
    next(error);
  }
});

router.patch("/:claimId/review", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { decision } = req.body;
    if (!["approved", "rejected"].includes(decision)) {
      return res.status(400).json({ message: "Decision must be approved or rejected." });
    }
    const claim = await Claim.findById(req.params.claimId);
    if (!claim) return res.status(404).json({ message: "Claim not found." });
    if (claim.status !== "pending") {
      return res.status(409).json({ message: "This claim has already been reviewed." });
    }

    claim.status = decision;
    claim.reviewedBy = req.user._id;
    claim.reviewedAt = new Date();
    await claim.save();

    if (decision === "approved") {
      await Item.findByIdAndUpdate(claim.item, { status: "resolved" });
      await Claim.updateMany(
        { item: claim.item, _id: { $ne: claim._id }, status: "pending" },
        { $set: { status: "rejected", reviewedBy: req.user._id, reviewedAt: new Date() } }
      );
    }
    res.json({ message: `Claim ${decision}.`, claim });
  } catch (error) {
    if (error.name === "CastError") return res.status(400).json({ message: "Invalid claim ID." });
    next(error);
  }
});

module.exports = router;
