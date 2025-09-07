const express = require('express');
const router = express.Router();

let Equipment = require("../models/equipment.js");
let EquipmentHeads = require("../models/equipmentHead.js");

router.get("/equipment", async (req, res) => {
  let equipment = await Equipment.find();
  res.send(equipment);
});

router.get("/equipmentHead", async (req, res) => {
  let equipmentHead = await EquipmentHeads.find();
  res.send(equipmentHead);
});

router.post("/createEquipmentHead", async (req, res) => {
  const newEquipmentHead = new EquipmentHeads({
    name: req.body.name,
    quantity: 0,
    equipment: [],
    type: req.body.type,
  });

  res.send(await newEquipmentHead.save());
});

router.post("/createEquipment", async (req, res) => {
  console.log(req.body.name);
  let equipmentHeadObject = await EquipmentHeads.findOne({ name: req.body.name });
  console.log(equipmentHeadObject);

  if (!equipmentHeadObject) {
    return res.status(404).send({ error: "Equipment head not found" });
  }

  const newEquipment = new Equipment({
    created: new Date(),
    location: req.body.location,
    name: req.body.name + " " + (equipmentHeadObject.equipment.length + 1),
    status: "Functional",
    type: req.body.type,
    updatedAt: new Date(),
  });

  await newEquipment.save();
  res.send(newEquipment);
});

router.put("/changeEquipmentHead", async (req, res) => {
  let equipmentHeadUpdate = await EquipmentHeads.findOne({
    name: req.body.name,
  });

  equipmentHeadUpdate.quantity += 1;
  equipmentHeadUpdate.equipment.push(req.body.equipment);

  await equipmentHeadUpdate.save();
  res.send("Equipemnt Head Updated");
});

router.put("/changeEquipmentAppointment", async (req, res) => {
  let equipmentUpdate = await Equipment.findOne({
    _id: req.body.equipment._id,
  });

  equipmentUpdate.appointments.push(req.body.appointment);

  await equipmentUpdate.save();
  res.send("Equipment Updated");
});

module.exports = router;