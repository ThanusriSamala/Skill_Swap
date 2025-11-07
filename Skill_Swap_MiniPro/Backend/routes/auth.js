// backend/routes/auth.js
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import User from "../models/User.js";
import dotenv from "dotenv";

dotenv.config();
const router = express.Router();

// helper to create transporter (supports Gmail App Password)
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: Number(process.env.SMTP_PORT) === 465, // true for 465
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

// ---------- Register ----------
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "All fields required" });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: "Email already registered" });

    const hash = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hash });
    await user.save();

    return res.status(201).json({ message: "User created" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

// ---------- Login ----------
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "All fields required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid email or password" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: "Invalid email or password" });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" });
    return res.json({ message: "Logged in", token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

// ---------- Forgot Password (send OTP) ----------
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "No user with that email" });

    const otp = String(Math.floor(100000 + Math.random() * 900000)); // 6-digit
    const otpHash = await bcrypt.hash(otp, 10);
    const otpExpires = Date.now() + 15 * 60 * 1000; // 15 minutes

    user.otpHash = otpHash;
    user.otpExpires = otpExpires;
    await user.save();

    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"SkillSwap" <${process.env.SMTP_USER}>`,
      to: user.email,
      subject: "Your SkillSwap Password Reset OTP",
      text: `Your OTP is ${otp}. It will expire in 15 minutes.`,
      html: `<p>Your OTP is <b>${otp}</b>. It will expire in 15 minutes.</p>`
    });

    return res.json({ message: "OTP sent to email" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

// ---------- Verify OTP ----------
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ message: "Email and OTP required" });

    const user = await User.findOne({ email });
    if (!user || !user.otpHash) return res.status(400).json({ message: "No OTP requested" });

    if (Date.now() > user.otpExpires) {
      user.otpHash = null;
      user.otpExpires = null;
      await user.save();
      return res.status(400).json({ message: "OTP expired" });
    }

    const match = await bcrypt.compare(otp, user.otpHash);
    if (!match) return res.status(400).json({ message: "Invalid OTP" });

    // OTP valid; respond success
    return res.json({ message: "OTP verified" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

// ---------- Reset Password ----------
router.post("/reset-password", async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) return res.status(400).json({ message: "Email, OTP and new password required" });

    const user = await User.findOne({ email });
    if (!user || !user.otpHash) return res.status(400).json({ message: "No OTP requested" });

    if (Date.now() > user.otpExpires) {
      user.otpHash = null;
      user.otpExpires = null;
      await user.save();
      return res.status(400).json({ message: "OTP expired" });
    }

    const match = await bcrypt.compare(otp, user.otpHash);
    if (!match) return res.status(400).json({ message: "Invalid OTP" });

    user.password = await bcrypt.hash(newPassword, 10);
    user.otpHash = null;
    user.otpExpires = null;
    await user.save();

    return res.json({ message: "Password has been reset" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

export default router;
