const uri = process.env.MEDIFLOWKEY;
let mongoose = require("mongoose");
const { createServer } = require("node:http");
const { Server } = require("socket.io");
const multer = require("multer");
const path = require("path");
const cron = require("node-cron");

let Appointment = require("./models/appointment.js");
let Messages = require("./models/messages.js");
let Users = require("./models/users.js");

const chatRooms = new Map();
const userSocketMap = new Map();
let io; 

const initializeDB = async () => {
    mongoose.connect(uri);

    let db = mongoose.connection;

    db.on("connected", function () {
        console.log("Mongo DB Atlas - Mediflow sucessfully connected");
    });
}

const setupMulter = () => {
    const storage = multer.diskStorage({
        destination: "../public/uploads/",
        filename: function (req, file, cb) {
            cb(
                null,
                file.fieldname + "-" + Date.now() + path.extname(file.originalname)
            );
        },
    });

    const upload = multer({
        storage: storage,
        limits: { fileSize: 1000000 },
        fileFilter: function (req, file, cb) {
            checkFileType(file, cb);
        },
    }).single("profilePic");

    function checkFileType(file, cb) {
        const filetypes = /jpeg|jpg|png|gif/;
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = filetypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb("Error: Images Only!");
        }
    }

    return upload;
}

const initializeSocketIO = async (app, port) => {
    const socketServer = createServer(app);
    io = new Server(socketServer, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
            credentials: true,
        },
    });

    socketServer.listen(port, () => {
        console.log("socket server running at port: " + port);
    });

    io.on("connection", (socket) => {
        console.log("user " + socket.id + " connected");

        socket.on("userConnected", (userId) => {
            let x = userSocketMap.get(userId);

            if (!x) {
                console.log("Saving socket from user: " + userId + " as " + socket.id);
                userSocketMap.set(userId, socket.id);
            }
        });

        socket.on("disconnect", () => {
            let userIdToDelete = null;
            for (let [userId, socketId] of userSocketMap.entries()) {
                if (socketId === socket.id) {
                    userIdToDelete = userId;
                    break; // Stop searching once we find the user
                }
            }
            if (userIdToDelete !== null) {
                userSocketMap.delete(userIdToDelete);
                console.log(`User ${userIdToDelete} disconnected and removed from map`);
            } else {
                console.log(`No user found for socket ${socket.id} on disconnect`);
            }
        });

        socket.on("joinRoom", (roomId) => {
            console.log(`Client wants to join room: ${roomId}`);
            socket.join(roomId);
        });

        socket.on("leaveRoom", (roomId) => {
            console.log(`Client wants to leave room: ${roomId}`);
            socket.leave(roomId);
        });

        socket.on("sendMessage", async ({ roomID, text, sender, senderId }) => {
            const message = new Messages({
                roomID: roomID,
                text: text,
                sender: sender,
                senderID: senderId,
                timestamp: new Date(),
            });

            await message.save();

            const numSocketsInRoom = io.sockets.adapter.rooms.get(roomID)?.size || 0;
            if (numSocketsInRoom === 2) {
                io.in(roomID).emit("receiveMessage", message);
            } else {
                //This means tthat the other user is not in the chat room and should be sent a notification
                //we gotta find the other socket first
                const userIds = roomID.split("-");
                const currentUserID = senderId;
                const otherUserID = userIds.find((id) => id !== currentUserID);
                const otherSocketID = userSocketMap.get(otherUserID);
                const otherSocket = io.sockets.sockets.get(otherSocketID);

                console.log(sender);
                console.log(text);
                if (otherSocket) {
                    otherSocket.emit("notification", {
                        sender: sender,
                        text: text,
                        roomID: roomID,
                    });
                }

                await message.save();

                const numSocketsInRoom = io.sockets.adapter.rooms.get(roomID)?.size || 0;
                if (roomID.indexOf("-") > -1 && numSocketsInRoom < 2) {
                    //This means tthat the other user is not in the chat room and should be sent a notification
                    //we gotta find the other socket first
                    const userIds = roomID.split("-");
                    const currentUserID = senderId;
                    const otherUserID = userIds.find(id => id !== currentUserID);
                    const otherSocketID = userSocketMap.get(otherUserID);
                    const otherSocket = io.sockets.sockets.get(otherSocketID);

                    if (otherSocket) {
                        otherSocket.emit('notification', { sender: sender, text: text, roomID: roomID });
                    }
                } else if (roomID.indexOf("-") === -1) {
                    const users = await Users.find({ appointments: roomID });
                    for (let i = 0; i < users.length; i++) {
                        const user = users[i];
                        if (user._id != senderId) {
                            console.log(user._id);
                            console.log(userSocketMap);
                            const otherSocketID = userSocketMap.get(user._id.toString());
                            const otherSocket = io.sockets.sockets.get(otherSocketID);
                            console.log(otherSocketID);
                            if (otherSocket) {
                                console.log("sendingNotif")
                                otherSocket.emit('notification', { sender: sender, text: text, roomID: roomID });
                            }
                        }
                    }

                }
                io.in(roomID).emit("receiveMessage", message);
                console.log(`Message sent in room ${roomID}: ${text}`);
            }
        });

    });

    return { socketServer, io };
}

const initializeCron = async () => {
    cron.schedule("* * * * *", async () => {
      console.log(`[Cron Job] Running job at ${new Date().toLocaleString()}`);
    
      const now = new Date();
      console.log(now);
      console.log(new Date(now.getTime() + 10 * 60 * 1000 + 60000));
    
      try {
        const upcomingAppointments = await Appointment.find({
          "procedures.scheduledStartTime": {
            $gte: now,
            $lte: new Date(now.getTime() + 10 * 60 * 1000 + 60000),
          },
          status: "pending", 
        })
        .populate({
            path: "procedures.procedure",
            model: "Procedure", 
          })
        .populate("procedures.staff");
    
        console.log(
          `[Cron Job] Found ${upcomingAppointments.length} upcoming appointments`
        );
    
        for (const appointment of upcomingAppointments) {
          const relevantProcedures = appointment.procedures.filter((procedure) => {
            const startTime = new Date(procedure.scheduledStartTime).getTime();
            return (
              startTime >= now.getTime() &&
              startTime <=
                new Date(now.getTime() + 10 * 60 * 1000 + 60000).getTime()
            );
          });
    
          for (const procedure of relevantProcedures) {
            if (!procedure.notificationsSent) {
              procedure.notificationsSent = [];
            }
            console.log(procedure)
    
            const startTime = new Date(procedure.scheduledStartTime).getTime();
    
            // Calculate the difference in minutes
            const diffInMinutes = Math.round(
              (startTime - now.getTime()) / (60 * 1000)
            );
            console.log("Minutes differ: ",diffInMinutes);
    
            let updated = false;
    
            for (const staff of procedure.staff) {
              const userSocketId = userSocketMap.get(staff._id.toString());
              console.log(userSocketId)
    
              if (
                diffInMinutes === 10 &&
                !procedure.notificationsSent.includes("10-min")
              ) {
                // Send 10-minute notification
                const message = `Reminder: You have a procedure scheduled in 10 minutes: ${procedure.procedure.name}. Click to view details.`;
                const notificationData = {
                    message,
                    procedure: {
                      name: procedure.procedure.name,
                      description: procedure.procedure.description,
                      scheduledStartTime: procedure.scheduledStartTime,
                      scheduledEndTime: procedure.scheduledEndTime,
                      room: procedure.procedure.room,
                    }
                  };
                if (userSocketId) {
                  io.to(userSocketId).emit("apptnotification", notificationData);
                  console.log(
                    `[Cron Job] Sent 10-minute reminder to user ${staff._id}`
                  );
                }
                procedure.notificationsSent.push("10-min");
                updated = true;
              }
    
              if (
                diffInMinutes === 5 &&
                !procedure.notificationsSent.includes("5-min")
              ) {
                // Send 5-minute notification
                const message = `Reminder: You have a procedure scheduled in 5 minutes: ${procedure.procedure.name}. Click to view details.`;
                const notificationData = {
                    message,
                    procedure: {
                      name: procedure.procedure.name,
                      description: procedure.procedure.description,
                      scheduledStartTime: procedure.scheduledStartTime,
                      scheduledEndTime: procedure.scheduledEndTime,
                      room: procedure.procedure.room,
                    }
                  };
                if (userSocketId) {
                  io.to(userSocketId).emit("apptnotification", notificationData);
                  console.log(
                    `[Cron Job] Sent 5-minute reminder to user ${staff._id}`
                  );
                }
                procedure.notificationsSent.push("5-min");
                updated = true;
              }
    
              if (
                diffInMinutes === 1 &&
                !procedure.notificationsSent.includes("start")
              ) {
                // Send start notification
                const message = `Reminder: You have a procedure starting: ${procedure.procedure.name}. Click to view details.`;
                const notificationData = {
                    message,
                    procedure: {
                      name: procedure.procedure.name,
                      description: procedure.procedure.description,
                      scheduledStartTime: procedure.scheduledStartTime,
                      scheduledEndTime: procedure.scheduledEndTime,
                      room: procedure.procedure.room,
                    }
                  };
                if (userSocketId) {
                  io.to(userSocketId).emit("apptnotification", notificationData);
                  console.log(
                    `[Cron Job] Sent start reminder to user ${staff._id}`
                  );
                }
                procedure.notificationsSent.push("start");
                updated = true;
              }
            }
    
            if (updated) {
              console.log("updated");
              await Appointment.updateOne(
                { "procedures._id": procedure._id },
                {
                  $set: {
                    "procedures.$.notificationsSent": procedure.notificationsSent,
                  },
                }
              ); // Save only once after all notifications are sent
            }
          }
        }
      } catch (error) {
        console.log("[Cron Job] Error checking for upcoming appointments:", error);
      }
    });
}

module.exports = { initializeDB, initializeSocketIO, initializeCron, setupMulter }