// controllers/userController.js
const User = require("../models/User");

// Profile Update Controller
exports.updateProfile = async (req, res) => {
  try {
    const { userId, name, avatar } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    // Database update (Agar MongoDB active hai)
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { name, avatar },
      { new: true },
    ).select("-password");

    res.status(200).json({
      message: "Profile updated successfully!",
      user: updatedUser || { _id: userId, name, avatar },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to update profile", error: error.message });
  }
};
