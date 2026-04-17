const allowedBookingStatus = ['booked', 'cancelled', 'attended', 'no_show'];

const validateCreateBooking = (payload) => {
  const { class_id } = payload;

  if (!class_id || Number(class_id) <= 0) {
    return 'class_id is required and must be a positive number';
  }

  return null;
};

const validateUpdateBooking = (payload) => {
  const { booking_status, notes } = payload;
  const keys = Object.keys(payload);

  if (keys.length === 0) {
    return 'At least one field is required for update';
  }

  if (booking_status && !allowedBookingStatus.includes(booking_status)) {
    return 'booking_status is invalid';
  }

  if (notes !== undefined && typeof notes !== 'string') {
    return 'notes must be a string';
  }

  return null;
};

module.exports = {
  validateCreateBooking,
  validateUpdateBooking,
};
