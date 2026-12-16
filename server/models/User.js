const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    bio: { type: String, default: "" },
    avatar: { type: String, default: "" },
    status: { type: String, default: "online" },
    customId: { type: String },
    systemUserId: { type: String },
  },
  { timestamps: true },
);

// IMPORTANT: Mongoose Model create karke hi export karein
const User = mongoose.models.User || mongoose.model("User", userSchema);

module.exports = User;
