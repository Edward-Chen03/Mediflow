const express = require('express');
const router = express.Router();

let Processes = require("../models/processes.js");
let Communication = require("../models/communication.js");

router.get("/processes", async (req, res) => {
  let processes = await Processes.find();
  res.send(processes);
});

router.get("/communication", async (req, res) => {
  let communication = await Communication.find();
  res.send(communication);
});

router.post("/createProcess", async (req, res) => {
  const newProcess = new Processes({
    name: req.body.name,
    components: req.body.components,
    created: new Date(),
  });

  res.send(await newProcess.save());
});

module.exports = router;