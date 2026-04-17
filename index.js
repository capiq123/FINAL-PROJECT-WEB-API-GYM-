const express = require('express');

const authRoutes = require('../modules/auth/auth.routes');
const trainersRoutes = require('../modules/trainers/trainers.routes');
const classesRoutes = require('../modules/classes/classes.routes');
const bookingsRoutes = require('../modules/bookings/bookings.routes');
const paymentsRoutes = require('../modules/payments/payments.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/trainers', trainersRoutes);
router.use('/classes', classesRoutes);
router.use('/bookings', bookingsRoutes);
router.use('/payments', paymentsRoutes);

module.exports = router;
