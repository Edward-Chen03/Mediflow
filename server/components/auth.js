const express = require('express');
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

// Import models
let Users = require("../models/users.js");

// Nodemailer setup
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "mediflow416@gmail.com",
    pass: "dvelemvixcjbdilq",
  },
});

// LOGIN
router.post("/login", async (req, res) => {
  console.log("Trying to login...");
  const { username, password } = req.body;
  const user = await Users.findOne({ email: username });
  if (user && bcrypt.compareSync(password, user.password)) {
    console.log("Logged in");
    const token = jwt.sign(
      { id: user._id, admin: user.role },
      "mediflow-jwt-secret-key",
      { expiresIn: "3h" }
    );

    res.send({
      success: true,
      user: user._id,
      name: user.name,
      token: token,
      profilePic: user.profilePic,
      isAdmin: user.admin,
    });
  } else {
    console.log("Failed to Login");
    res.send({
      success: false,
      message: "Invalid Input: Incorrect Email/Password!",
    });
  }
});

// CHECK SESSION
router.get("/check-session", (req, res) => {
  console.log(req.session);
  if (req.session.user) {
    res.send({ loggedIn: true });
  } else {
    res.send({ loggedIn: false });
  }
});

// FORGOT PASSWORD
router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;

  try {
    const user = await Users.findOne({ email });
    if (!user) {
      return res.status(404).send("User not found");
    }
    const token = crypto.randomBytes(20).toString("hex");

    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour

    await user.save();

    const mailOptions = {
      from: "mediflow416@gmail.com",
      to: user.email,
      subject: "Password Reset",
      text: `You are receiving this because you (or someone else) have requested the reset of the password for your account.
        Please click on the following link, or paste this into your browser to complete the process:
        https://mediflow-hsr8.onrender.com/reset/${token}`,
    };

    transporter.sendMail(mailOptions, (err, response) => {
      if (err) {
        console.log("There was an error: ", err);
      } else {
        res.status(200).json("Recovery email sent");
      }
    });
  } catch (err) {
    res.status(500).send("Server error");
  }
});

// RESET PASSWORD
router.post("/reset/:token", async (req, res) => {
  try {
    console.log(req.params.token);
    const user = await Users.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res
        .status(400)
        .send("Password reset token is invalid or has expired.");
    }

    const saltRounds = 10;
    const hashedPass = bcrypt.hashSync(req.body.password, saltRounds);
    user.password = hashedPass;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();
    res.status(200).send("Password has been updated");
  } catch (err) {
    res.status(500).send("Server error");
  }
});

// DECODE COOKIES
router.post("/decode", async (req, res) => {
  const cookieHeader = req.body.cookies;
  console.log("Hopefully there are cookies");
  console.log(req.body.cookies);
  res.send(cookieHeader);
});

module.exports = router;