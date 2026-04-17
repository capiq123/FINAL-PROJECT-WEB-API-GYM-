const express = require('express');

const authMiddleware = require('../../middlewares/auth.middleware');
const {
  getAllPayments,
  getPaymentById,
  createPayment,
  updatePayment,
  deletePayment,
  getStripePublishableKey,
  createPaymentIntent,
  confirmPayment,
} = require('./payments.controller');

const router = express.Router();

router.use(authMiddleware);

// Stripe payment endpoints
router.get('/stripe-key', getStripePublishableKey);
router.post('/create-intent', createPaymentIntent);
router.post('/confirm', confirmPayment);

// CRUD endpoints
router.get('/', getAllPayments);
router.get('/:id', (req, res, next) => {
  if (req.params.id === 'stripe-key') {
    return getStripePublishableKey(req, res, next);
  }
  return getPaymentById(req, res, next);
});
router.post('/', createPayment);
router.patch('/:id', updatePayment);
router.delete('/:id', deletePayment);

module.exports = router;
