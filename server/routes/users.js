const express = require("express");
const router = express.Router();
const User = require("../models/User");
const protect = require("../middleware/authmiddleware"); // Aapka auth middleware file

// 1. GET /api/users/search (User Search Route)
router.get("/search", protect, async (req, res) => {
  try {
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({ message: "Search query is required" });
    }

    // Email, customId, systemUserId ya Name se search karein
    const users = await User.find({
      $or: [
        { email: { $regex: query, $options: "i" } },
        { customId: { $regex: query, $options: "i" } },
        { systemUserId: { $regex: query, $options: "i" } },
        { name: { $regex: query, $options: "i" } },
      ],
    }).select("-password");

    if (!users || users.length === 0) {
      return res.status(404).json({ message: "No user found" });
    }

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. PUT /api/users/update/:id (ID URL Params se update karne ke liye)
router.put("/update/:id", protect, async (req, res) => {
  try {
    const { name, bio, avatar, status } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { name, bio, avatar, status },
      { new: true, runValidators: true },
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. PUT /api/users/update-profile (Request body userId se update karne ke liye)
router.put("/update-profile", protect, async (req, res) => {
  try {
    const { userId, name, bio, status, avatar } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const query = {
      $or: [{ customId: userId }, { systemUserId: userId }],
    };

    if (userId.match(/^[0-9a-fA-F]{24}$/)) {
      query.$or.push({ _id: userId });
    }

    const updatedUser = await User.findOneAndUpdate(
      query,
      { name, bio, status, avatar },
      { new: true, runValidators: true },
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      message: "Profile updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
