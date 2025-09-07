const express = require('express');
const router = express.Router();
const { setupMulter } = require("../config.js");

let Users = require("../models/users.js");
let Appointment = require("../models/appointment.js");
let Processes = require("../models/processes.js");

const upload = setupMulter();

router.get("/users", async (req, res) => {
  let users = await Users.find();
  res.send(users);
});

router.get("/userID/:userId", async (req, res) => {
  const { userId } = req.params;
  let user = await Users.findOne({ _id: userId });
  res.send(user);
});

router.get("/user/:email", async (req, res) => {
  const { email } = req.params;

  try {
    const user = await Users.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/userAppointments/:userId", async (req, res) => {
  const { userId } = req.params;

  const appointmentDetails = [];
  const user = await Users.findOne({ _id: userId });
  const appointments = user.appointments;
  for (const appointmentId of appointments) {
    const appointment = await Appointment.findOne({ _id: appointmentId });

    const processName = await Processes.findOne({ _id: appointment.process });
    const patientName = await Users.findOne({ _id: appointment.patient });

    appointmentDetails.push({ processName, patientName });
  }

  res.send(user);
});

router.get("/processes/user/:userId", async (req, res) => {
  console.log("here");
  const { userId } = req.params;

  try {
    const user = await Users.findOne({ _id: userId }).populate("processes");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user.processes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/procedures/user/:userId", async (req, res) => {
  try {
    const user = await Users.findOne({ _id: req.params.userId }).populate({
      path: "processes",
      populate: { path: "components" },
    });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const procedures = user.processes
      .map((process) => process.components)
      .flat();
    res.json(procedures);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/createUser", async (req, res) => {
  const { admin, name, email, password, role, schedule } = req.body;

  // Extract schedule data for each day
  const processedSchedule = {};
  for (const day in schedule) {
    processedSchedule[day] = schedule[day].map(({ start, end }) => ({
      start,
      end,
    }));
  }

  const newUser = new Users({
    admin,
    name,
    email,
    joined: new Date(),
    password,
    processes: [],
    role,
    schedule: processedSchedule,
    resetPasswordToken: "",
    resetPasswordExpire: new Date(),
  });

  res.send(await newUser.save());
});

router.post("/profile-upload/:userId", async (req, res) => {
  upload(req, res, async (error) => {
    if (error) {
      console.log("Error 1 " + error);
      return res.status(500).json({ message: error });
    }
    if (!req.file) {
      console.log("Error 2 " + error);
      return res.status(400).json({ message: "Please upload a file!" });
    }

    try {
      const { userId } = req.params;

      const user = await Users.findByIdAndUpdate(
        userId,
        { profilePic: req.file.path },
        { new: true }
      );
      res
        .status(200)
        .json({
          message: "Profile picture updated successfully!",
          imagePath: user.profilePic,
        });
    } catch (err) {
      console.log("Error 3 " + err);
      res.status(500).json({ message: "Error uploading!" });
    }
  });
});

router.put("/changeStaffAppointment", async (req, res) => {
  let staffUpdate = await Users.findOne({ _id: req.body.staffName._id });

  staffUpdate.appointments.push(req.body.appointment);

  await staffUpdate.save();
  res.send("Users's Appointment Updated");
});

module.exports = router;