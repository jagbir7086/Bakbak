const jwt = require("jsonwebtoken");
const User = require("../models/User");

// JWT Token Generate karne ka helper function
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || "secret", {
    expiresIn: "7d",
  });
};

// 1. SIGNUP CONTROLLER
exports.signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Check if user exists in DB
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "User already exists with this email" });
    }

    // Unique system ID generate karein
    const systemUserId = "#BAK" + Math.floor(1000 + Math.random() * 9000);

    // MongoDB me user save karein
    const newUser = await User.create({
      name,
      email,
      password,
      systemUserId,
      customId: systemUserId,
    });

    const userResponse = newUser.toObject();
    delete userResponse.password;

    // Real JWT Token Generate Karein
    const token = generateToken(newUser._id);

    res.status(201).json({
      message: "User registered successfully!",
      token,
      user: userResponse,
    });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 2. LOGIN CONTROLLER
exports.login = async (req, res) => {
  try {
    const { identifier, email, password } = req.body;
    const userEmail = email || identifier;

    if (!userEmail || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Database se user search karein
    const user = await User.findOne({ email: userEmail });
    if (!user) {
      return res
        .status(404)
        .json({ message: "User not found. Please signup first." });
    }

    // Password check
    if (user.password !== password) {
      return res.status(400).json({ message: "Invalid password" });
    }

    const userResponse = user.toObject();
    delete userResponse.password;

    // Real JWT Token Generate Karein
    const token = generateToken(user._id);

    res.status(200).json({
      message: "Login successful!",
      token,
      user: userResponse,
    });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
