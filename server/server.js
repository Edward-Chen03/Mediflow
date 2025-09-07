const express = require("express");
const app = express();
const cors = require("cors");
const cookieParser = require("cookie-parser");
app.use(express.json());
app.use(express.static("../public"));
app.use(cookieParser());
app.use(
  cors({
    origin: [
      "https://mediflow-hsr8.onrender.com",
      /^http:\/\/localhost(:\d+)?$/,
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  })
);
const routes = require("./utils/routes.js")
app.use(routes); 

const { initializeDB, initializeSocketIO, initializeCron, setupMulter } = require("./config.js");

const upload = setupMulter();

const port = 8000;

// Initialize database
initializeDB();

let socketServer, io;
initializeSocketIO(app, port).then(({ socketServer: ss, io: ioInstance }) => {
  socketServer = ss;
  io = ioInstance;
  
  initializeCron();

});


module.exports = { app, socketServer };