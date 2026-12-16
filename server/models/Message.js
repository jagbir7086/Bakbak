const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: { type: String, default: "" },
    mediaUrl: { type: String, default: "" }, // Voice notes ya files ke liye
    audioUrl: { type: String, default: "" },
    messageType: { type: String, enum: ["text", "audio"], default: "text" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Message", messageSchema);
