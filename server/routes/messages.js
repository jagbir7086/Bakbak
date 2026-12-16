const express = require("express");
const Message = require("../models/Message");
const router = express.Router();

// Fetch Messages between two users
router.get("/:userId/:partnerId", async (req, res) => {
  try {
    const { userId, partnerId } = req.params;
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
