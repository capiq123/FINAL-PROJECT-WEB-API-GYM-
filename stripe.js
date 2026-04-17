const Stripe = require('stripe');

const stripeSecretKey = process.env.STRIPE_SECRET_KEY || '';

if (!stripeSecretKey || stripeSecretKey.startsWith('sk_test_')) {
  if (stripeSecretKey === 'sk_test_51234567890123456789' || !stripeSecretKey) {
    console.warn('⚠️  Stripe secret key not properly configured. Payments will not work.');
  }
}

const stripe = new Stripe(stripeSecretKey);

module.exports = stripe;
