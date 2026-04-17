const isPositiveNumber = (value) => typeof value === 'number' && value >= 0;

const validateCreateTrainer = (payload) => {
  const { user_id, specialization, hourly_rate, experience_years } = payload;

  if (!user_id || Number(user_id) <= 0) {
    return 'user_id is required and must be a positive number';
  }

  if (!specialization || typeof specialization !== 'string') {
    return 'specialization is required';
  }

  if (hourly_rate !== undefined && !isPositiveNumber(Number(hourly_rate))) {
    return 'hourly_rate must be a non-negative number';
  }

  if (experience_years !== undefined && Number(experience_years) < 0) {
    return 'experience_years must be a non-negative number';
  }

  return null;
};

const validateUpdateTrainer = (payload) => {
  const allowedFields = ['specialization', 'bio', 'hourly_rate', 'experience_years'];
  const keys = Object.keys(payload);

  if (keys.length === 0) {
    return 'At least one field is required for update';
  }

  const invalidField = keys.find((key) => !allowedFields.includes(key));
  if (invalidField) {
    return `Field ${invalidField} is not allowed`;
  }

  if (payload.hourly_rate !== undefined && Number(payload.hourly_rate) < 0) {
    return 'hourly_rate must be a non-negative number';
  }

  if (payload.experience_years !== undefined && Number(payload.experience_years) < 0) {
    return 'experience_years must be a non-negative number';
  }

  return null;
};

module.exports = {
  validateCreateTrainer,
  validateUpdateTrainer,
};
