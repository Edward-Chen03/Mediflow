const express = require('express')
const router = express.Router()
const { conditionalAuth } = require('./middleware.js');

const authRoutes = require('../components/auth.js');
const userRoutes = require('../components/users.js');
const procedureRoutes = require('../components/procedures.js');
const equipmentRoutes = require('../components/equipment.js');
const roomRoutes = require('../components/rooms.js');
const appointmentRoutes = require('../components/appointments.js');
const messageRoutes = require('../components/messages.js');
const processRoutes = require('../components/processes.js');

router.use(conditionalAuth);
router.use('', authRoutes);
router.use('', userRoutes);
router.use('', procedureRoutes);
router.use('', equipmentRoutes);
router.use('', roomRoutes);
router.use('', appointmentRoutes);
router.use('', messageRoutes);
router.use('', processRoutes);

module.exports = router;