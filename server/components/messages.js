const express = require('express');
const router = express.Router();

let Messages = require("../models/messages.js");

router.get("/messages/:roomID", async (req, res) => {
  const roomID = req.params.roomID;
  let messages = await Messages.find({ roomID: roomID });
  res.send(messages);
});

module.exports = router;