const express = require('express');
const router = express.Router();

let Procedures = require("../models/procedure.js");

router.get("/procedures", async (req, res) => {
  let procedures = await Procedures.find();
  res.send(procedures);
});

router.post("/createProcedure", async (req, res) => {
  const newProcedure = new Procedures({
    created: new Date(),
    description: req.body.description,
    estimatedDuration: req.body.timeDuration,
    name: req.body.name,
    requiredRoomType: req.body.requiredRoomType,
    staffType: req.body.staffType,
  });

  res.send(await newProcedure.save());
});

module.exports = router;