const bcrypt = require("bcryptjs");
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
    const name = req.body.name?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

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
    const hashedPassword = await bcrypt.hash(password, 10);

    // MongoDB me user save karein
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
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
    const rawIdentifier = (email || identifier || "").trim();

    if (!rawIdentifier || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Search by email, customId, or systemUserId
    const user = await User.findOne({
      $or: [
        { email: rawIdentifier.toLowerCase() },
        { email: rawIdentifier },
        { customId: rawIdentifier },
        { systemUserId: rawIdentifier },
      ],
    });
    if (!user) {
      return res
        .status(404)
        .json({ message: "User not found. Please signup first." });
    }

    // Password check (supports hashed and legacy plaintext passwords)
    const isMatch = user.password.startsWith("$2")
      ? await bcrypt.compare(password, user.password)
      : user.password === password;

    if (!isMatch) {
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
