const express = require('express');
const router = express.Router();

let Rooms = require("../models/room.js");

router.get("/rooms", async (req, res) => {
  let rooms = await Rooms.find();
  res.send(rooms);
});

router.post("/createRoom", async (req, res) => {
  const newRoom = new Rooms({
    created: new Date(),
    equipment: [],
    name: req.body.name,
    status: req.body.status,
    type: req.body.type,
    updatedAt: new Date(),
    roomID: req.body.roomID,
  });

  res.send(await newRoom.save());
});

router.put("/changeRoomAppointment", async (req, res) => {
  console.log(req.body.roomObject);

  let roomUpdate = await Rooms.findOne({ _id: req.body.roomObject._id });

  roomUpdate.appointments.push(req.body.appointment);

  await roomUpdate.save();
  res.send("Users's Appointment Updated");
});

module.exports = router;