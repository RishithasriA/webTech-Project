const router = require("express").Router();
const Claim = require("../models/Claim");
const Item = require("../models/Item");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.get("/stats", protect, adminOnly, async (req, res, next) => {
  try {
    const [totalItems, openItems, claimedItems, totalClaims, pendingClaims, approvedClaims, rejectedClaims] =
      await Promise.all([
        Item.countDocuments(),
        Item.countDocuments({ status: "open" }),
        Item.countDocuments({ status: "claimed" }),
        Claim.countDocuments(),
        Claim.countDocuments({ status: "pending" }),
        Claim.countDocuments({ status: "approved" }),
        Claim.countDocuments({ status: "rejected" })
      ]);
    res.json({
      stats: {
        totalItems, openItems, claimedItems,
        totalClaims, pendingClaims, approvedClaims, rejectedClaims
      }
    });
  } catch (error) { next(error); }
});

router.post("/:itemId", protect, async (req, res, next) => {
  try {
    if (!require("mongoose").isValidObjectId(req.params.itemId)) {
      return res.status(404).json({ message: "Item not found." });
    }
    const { message } = req.body;
    if (!message || !message.trim()) return res.status(400).json({ message: "Claim message is required." });

    const item = await Item.findById(req.params.itemId);
    if (!item) return res.status(404).json({ message: "Item not found." });
    if (String(item.postedBy) === String(req.user._id)) {
      return res.status(400).json({ message: "You cannot claim an item you reported." });
    }
    if (item.status !== "open") return res.status(400).json({ message: "This item is no longer open for claims." });

    const existing = await Claim.findOne({
      item: item._id, claimedBy: req.user._id, status: "pending"
    });
    if (existing) return res.status(409).json({ message: "You already have a pending claim for this item." });

    const claim = await Claim.create({ item: item._id, claimedBy: req.user._id, message: message.trim() });
    res.status(201).json({ message: "Claim submitted successfully.", claim });
  } catch (error) { next(error); }
});

router.get("/mine/list", protect, async (req, res, next) => {
  try {
    const claims = await Claim.find({ claimedBy: req.user._id })
      .populate("item").sort({ createdAt: -1 });
    res.json({ claims });
  } catch (error) { next(error); }
});

router.get("/", protect, adminOnly, async (req, res, next) => {
  try {
    const claims = await Claim.find()
      .populate("item")
      .populate("claimedBy", "name email")
      .sort({ createdAt: -1 });
    res.json({ claims });
  } catch (error) { next(error); }
});

router.patch("/:claimId/review", protect, adminOnly, async (req, res, next) => {
  try {
    const { decision } = req.body;
    if (!["approved", "rejected"].includes(decision)) {
      return res.status(400).json({ message: "Decision must be approved or rejected." });
    }

    const claim = await Claim.findById(req.params.claimId);
    if (!claim) return res.status(404).json({ message: "Claim not found." });
    if (claim.status !== "pending") return res.status(400).json({ message: "This claim has already been reviewed." });

    claim.status = decision;
    claim.reviewedBy = req.user._id;
    claim.reviewedAt = new Date();
    await claim.save();

    if (decision === "approved") {
      await Item.findByIdAndUpdate(claim.item, { status: "claimed" });
      await Claim.updateMany(
        { item: claim.item, _id: { $ne: claim._id }, status: "pending" },
        { status: "rejected", reviewedBy: req.user._id, reviewedAt: new Date() }
      );
    }

    res.json({ message: `Claim ${decision} successfully.`, claim });
  } catch (error) { next(error); }
});

module.exports = router;
