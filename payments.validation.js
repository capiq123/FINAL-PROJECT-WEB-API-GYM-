const allowedPaymentMethod = ['card', 'online_banking', 'ewallet', 'cash'];
const allowedProvider = ['stripe', 'paypal', 'manual', 'other'];
const allowedPaymentStatus = ['pending', 'paid', 'failed', 'refunded'];

const validateCreatePayment = (payload) => {
  const { booking_id, payment_method, provider } = payload;

  if (!booking_id || Number(booking_id) <= 0) {
    return 'booking_id is required and must be a positive number';
  }

  if (!payment_method || !allowedPaymentMethod.includes(payment_method)) {
    return 'payment_method is invalid';
  }

  if (!provider || !allowedProvider.includes(provider)) {
    return 'provider is invalid';
  }

  return null;
};

const validateUpdatePayment = (payload) => {
  const keys = Object.keys(payload);
  const allowedFields = ['payment_status', 'provider_transaction_id', 'paid_at'];

  if (keys.length === 0) {
    return 'At least one field is required for update';
  }

  const invalidField = keys.find((key) => !allowedFields.includes(key));
  if (invalidField) {
    return `Field ${invalidField} is not allowed`;
  }

  if (payload.payment_status && !allowedPaymentStatus.includes(payload.payment_status)) {
    return 'payment_status is invalid';
  }

  return null;
};

module.exports = {
  validateCreatePayment,
  validateUpdatePayment,
};
