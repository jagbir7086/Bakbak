const express = require("express");
const Message = require("../models/Message");
const protect = require("../middleware/authmiddleware");
const router = express.Router();

// Fetch Messages between two users
router.get("/:userId/:partnerId", protect, async (req, res) => {
  try {
    const { userId, partnerId } = req.params;
    if (req.user.id !== userId && req.user.id !== partnerId) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const messages = await Message.find({
      $or: [
        { sender: userId, recipient: partnerId },
        { sender: partnerId, recipient: userId },
      ],
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
