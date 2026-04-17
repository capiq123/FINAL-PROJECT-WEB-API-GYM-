const allowedClassTypes = ['yoga', 'cardio', 'strength', 'hiit', 'pilates', 'other'];
const allowedStatus = ['scheduled', 'cancelled', 'completed'];

const validateCreateClass = (payload) => {
  const {
    trainer_id,
    title,
    class_type,
    capacity,
    start_time,
    end_time,
    location,
    price,
  } = payload;

  if (!trainer_id || Number(trainer_id) <= 0) {
    return 'trainer_id is required and must be a positive number';
  }

  if (!title || typeof title !== 'string') {
    return 'title is required';
  }

  if (!class_type || !allowedClassTypes.includes(class_type)) {
    return 'class_type is required and must be valid';
  }

  if (!capacity || Number(capacity) <= 0) {
    return 'capacity must be greater than 0';
  }

  if (!start_time || !end_time) {
    return 'start_time and end_time are required';
  }

  if (new Date(end_time) <= new Date(start_time)) {
    return 'end_time must be after start_time';
  }

  if (!location || typeof location !== 'string') {
    return 'location is required';
  }

  if (price === undefined || Number(price) < 0) {
    return 'price is required and must be non-negative';
  }

  return null;
};

const validateUpdateClass = (payload) => {
  const allowedFields = [
    'trainer_id',
    'title',
    'description',
    'class_type',
    'capacity',
    'start_time',
    'end_time',
    'location',
    'price',
    'status',
  ];

  const keys = Object.keys(payload);
  if (keys.length === 0) {
    return 'At least one field is required for update';
  }

  const invalidField = keys.find((key) => !allowedFields.includes(key));
  if (invalidField) {
    return `Field ${invalidField} is not allowed`;
  }

  if (payload.class_type && !allowedClassTypes.includes(payload.class_type)) {
    return 'class_type is invalid';
  }

  if (payload.status && !allowedStatus.includes(payload.status)) {
    return 'status is invalid';
  }

  if (payload.capacity !== undefined && Number(payload.capacity) <= 0) {
    return 'capacity must be greater than 0';
  }

  if (payload.price !== undefined && Number(payload.price) < 0) {
    return 'price must be non-negative';
  }

  if (payload.start_time && payload.end_time) {
    if (new Date(payload.end_time) <= new Date(payload.start_time)) {
      return 'end_time must be after start_time';
    }
  }

  return null;
};

module.exports = {
  validateCreateClass,
  validateUpdateClass,
};
