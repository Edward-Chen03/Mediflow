const express = require('express');
const router = express.Router();

let Appointment = require("../models/appointment.js");

router.get("/appointments", async (req, res) => {
  let appointments = await Appointment.find();
  res.send(appointments);
});

router.get("/profileappt", async (req, res) => {
  try {
    let appointments = await Appointment.find().populate({
      path: "procedures.procedure", 
      model: "Procedure",
    });
    res.send(appointments);
  } catch (error) {
    console.error(error);
    res.status(500).send("Error retrieving appointments.");
  }
});

router.get("/appointments/pending", async (req, res) => {
  try {
    let pendingAppointments = await Appointment.find({ status: "pending" });
    res.send(pendingAppointments);
  } catch (error) {
    res.status(500).send({
      message: "Error fetching pending appointments",
      error: error.message,
    });
  }
});

router.post("/requestAppointment", async (req, res) => {
  const newAppointment = new Appointment({
    created: new Date(),
    patient: req.body.patient,
    procedures: req.body.procedures,
    process: req.body.process,
    status: "pending",
  });

  res.send(await newAppointment.save());
});

router.put("/updateAppointmentStatus", async (req, res) => {
  const { appointmentId, newStatus } = req.body;

  try {
    const updatedAppointment = await Appointment.findByIdAndUpdate(
      appointmentId,
      {
        status: newStatus,
      },
      { new: true }
    ); // Return the updated document

    if (!updatedAppointment) {
      return res.status(404).send("Appointment not found.");
    }

    res.send(updatedAppointment);
  } catch (error) {
    res.status(400).send(error);
  }
});

module.exports = router;