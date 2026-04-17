const express = require('express');

const authMiddleware = require('../../middlewares/auth.middleware');
const validateMiddleware = require('../../middlewares/validate.middleware');
const { bookingRateLimit } = require('../../middlewares/rateLimit.middleware');
const {
  validateCreateBooking,
  validateUpdateBooking,
} = require('./bookings.validation');
const {
  getAllBookings,
  getBookingById,
  createBooking,
  updateBooking,
  deleteBooking,
} = require('./bookings.controller');

const router = express.Router();

router.use(authMiddleware);

router.get('/', getAllBookings);
router.get('/:id', getBookingById);
router.post('/', bookingRateLimit, validateMiddleware(validateCreateBooking), createBooking);
router.patch('/:id', validateMiddleware(validateUpdateBooking), updateBooking);
router.delete('/:id', deleteBooking);

module.exports = router;
