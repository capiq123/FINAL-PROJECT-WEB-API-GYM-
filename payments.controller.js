const { pool } = require('../../config/db');
const stripe = require('../../config/stripe');
const { validateCreatePayment, validateUpdatePayment } = require('./payments.validation');

const STRIPE_PLACEHOLDER_SECRET = 'sk_test_51234567890123456789';
const STRIPE_PLACEHOLDER_PUBLISHABLE = 'pk_test_51234567890123456789';

const hasConfiguredStripeSecret = () => {
  const key = process.env.STRIPE_SECRET_KEY || '';
  return Boolean(key && /^sk_(test|live)_/.test(key) && key !== STRIPE_PLACEHOLDER_SECRET);
};

const hasConfiguredStripePublishable = () => {
  const key = process.env.STRIPE_PUBLISHABLE_KEY || '';
  return Boolean(key && /^pk_(test|live)_/.test(key) && key !== STRIPE_PLACEHOLDER_PUBLISHABLE);
};

const getAllPayments = async (req, res, next) => {
  try {
    let query =
      `SELECT p.*, b.user_id, b.class_id, c.title AS class_title, c.start_time
       FROM payments p
       INNER JOIN bookings b ON b.id = p.booking_id
       INNER JOIN classes c ON c.id = b.class_id`;
    const values = [];

    if (req.user.role !== 'admin') {
      query += ' WHERE b.user_id = ?';
      values.push(req.user.id);
    }

    query += ' ORDER BY p.id DESC';

    const [rows] = await pool.execute(query, values);

    let missingQuery =
      `SELECT b.id AS booking_id, b.user_id, b.class_id, c.title AS class_title, c.start_time, c.price
       FROM bookings b
       INNER JOIN classes c ON c.id = b.class_id
       LEFT JOIN payments p ON p.booking_id = b.id
       WHERE p.id IS NULL
       AND b.booking_status IN ('booked', 'attended', 'no_show')`;
    const missingValues = [];

    if (req.user.role !== 'admin') {
      missingQuery += ' AND b.user_id = ?';
      missingValues.push(req.user.id);
    }

    missingQuery += ' ORDER BY b.id DESC';

    const [missingRows] = await pool.execute(missingQuery, missingValues);

    const synthesizedPendingRows = missingRows.map((item) => ({
      id: null,
      booking_id: item.booking_id,
      amount: Number(item.price) || 0,
      currency: 'RM',
      payment_method: 'card',
      provider: 'stripe',
      provider_transaction_id: null,
      payment_status: 'pending',
      paid_at: null,
      created_at: null,
      updated_at: null,
      user_id: item.user_id,
      class_id: item.class_id,
      class_title: item.class_title,
      start_time: item.start_time,
    }));

    const allRows = [...rows, ...synthesizedPendingRows]
      .sort((a, b) => Number(b.booking_id) - Number(a.booking_id));

    return res.status(200).json({
      success: true,
      message: 'Payments fetched successfully',
      data: allRows,
    });
  } catch (error) {
    return next(error);
  }
};

const getPaymentById = async (req, res, next) => {
  try {
    const paymentId = Number(req.params.id);

    if (!paymentId || paymentId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid payment id' });
    }

    const [rows] = await pool.execute(
      `SELECT p.*, b.user_id, b.class_id
       FROM payments p
       INNER JOIN bookings b ON b.id = p.booking_id
       WHERE p.id = ?
       LIMIT 1`,
      [paymentId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    const payment = rows[0];

    if (req.user.role !== 'admin' && payment.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to access this payment',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Payment fetched successfully',
      data: payment,
    });
  } catch (error) {
    return next(error);
  }
};

const createPayment = async (req, res, next) => {
  try {
    const validationError = validateCreatePayment(req.body);
    if (validationError) {
      return res.status(422).json({ success: false, message: validationError });
    }

    const { booking_id, payment_method, provider } = req.body;

    const [bookings] = await pool.execute(
      `SELECT b.id, b.user_id, c.price
       FROM bookings b
       INNER JOIN classes c ON c.id = b.class_id
       WHERE b.id = ?
       LIMIT 1`,
      [booking_id]
    );

    if (bookings.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const booking = bookings[0];

    if (req.user.role !== 'admin' && booking.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to create payment for this booking',
      });
    }

    const [existing] = await pool.execute(
      'SELECT id, payment_status FROM payments WHERE booking_id = ? LIMIT 1',
      [booking_id]
    );

    if (existing.length > 0) {
      if (existing[0].payment_status === 'paid') {
        return res.status(409).json({
          success: false,
          message: 'Payment already completed for this booking',
        });
      }

      return res.status(409).json({
        success: false,
        message: 'Payment already exists for this booking and is pending',
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO payments
      (booking_id, amount, currency, payment_method, provider, payment_status)
      VALUES (?, ?, 'RM', ?, ?, 'pending')`,
      [booking_id, Number(booking.price), payment_method, provider]
    );

    return res.status(201).json({
      success: true,
      message: 'Payment created successfully',
      data: { id: result.insertId },
    });
  } catch (error) {
    return next(error);
  }
};

const updatePayment = async (req, res, next) => {
  try {
    const paymentId = Number(req.params.id);

    if (!paymentId || paymentId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid payment id' });
    }

    const validationError = validateUpdatePayment(req.body);
    if (validationError) {
      return res.status(422).json({ success: false, message: validationError });
    }

    const [existing] = await pool.execute(
      `SELECT p.id, b.user_id
       FROM payments p
       INNER JOIN bookings b ON b.id = p.booking_id
       WHERE p.id = ?
       LIMIT 1`,
      [paymentId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    if (req.user.role !== 'admin' && existing[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to update this payment',
      });
    }

    const fields = [];
    const values = [];

    Object.entries(req.body).forEach(([key, value]) => {
      fields.push(`${key} = ?`);
      values.push(value);
    });

    if (req.body.payment_status === 'paid' && !req.body.paid_at) {
      fields.push('paid_at = CURRENT_TIMESTAMP');
    }

    values.push(paymentId);

    await pool.execute(
      `UPDATE payments SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      values
    );

    return res.status(200).json({
      success: true,
      message: 'Payment updated successfully',
    });
  } catch (error) {
    return next(error);
  }
};

const deletePayment = async (req, res, next) => {
  try {
    const paymentId = Number(req.params.id);

    if (!paymentId || paymentId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid payment id' });
    }

    const [existing] = await pool.execute(
      `SELECT p.id, b.user_id
       FROM payments p
       INNER JOIN bookings b ON b.id = p.booking_id
       WHERE p.id = ?
       LIMIT 1`,
      [paymentId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    if (req.user.role !== 'admin' && existing[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to delete this payment',
      });
    }

    await pool.execute('DELETE FROM payments WHERE id = ?', [paymentId]);

    return res.status(200).json({
      success: true,
      message: 'Payment deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
};

const getStripePublishableKey = async (req, res) => {
  try {
    const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY || '';
    const isConfigured = hasConfiguredStripePublishable();

    return res.status(200).json({
      success: true,
      publishableKey,
      isConfigured,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to get Stripe key',
    });
  }
};

const createPaymentIntent = async (req, res, next) => {
  try {
    const { booking_id } = req.body;
    const userId = req.user.id;

    if (!hasConfiguredStripeSecret()) {
      return res.status(503).json({
        success: false,
        message: 'Stripe secret key is not configured',
      });
    }

    if (!booking_id) {
      return res.status(422).json({
        success: false,
        message: 'Booking ID is required',
      });
    }

    const [bookings] = await pool.execute(
      `SELECT b.id, b.user_id, b.booking_status, c.title, c.start_time, c.price, u.email
       FROM bookings b
       INNER JOIN classes c ON c.id = b.class_id
       INNER JOIN users u ON u.id = b.user_id
       WHERE b.id = ? LIMIT 1`,
      [booking_id]
    );

    if (bookings.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const booking = bookings[0];

    if (booking.booking_status === 'cancelled') {
      return res.status(422).json({
        success: false,
        message: 'Cannot pay for a cancelled booking',
      });
    }

    const amountInCents = Math.round(Number(booking.price) * 100);

    if (!amountInCents || amountInCents <= 0) {
      return res.status(422).json({
        success: false,
        message: 'Invalid booking price for payment',
      });
    }

    if (req.user.role !== 'admin' && booking.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to pay for this booking',
      });
    }

    const [existingPaymentRows] = await pool.execute(
      `SELECT id, payment_status
       FROM payments
       WHERE booking_id = ?
       LIMIT 1`,
      [booking_id]
    );

    if (existingPaymentRows.length > 0 && existingPaymentRows[0].payment_status === 'paid') {
      return res.status(409).json({
        success: false,
        message: 'This booking has already been paid',
      });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'myr',
      receipt_email: booking.email,
      automatic_payment_methods: { enabled: true },
      metadata: {
        booking_id: String(booking_id),
        user_id: String(userId),
        class_title: booking.title,
      },
      description: `Payment for ${booking.title}`,
    }, {
      idempotencyKey: `booking-${booking_id}-user-${userId}`,
    });

    let paymentId = null;

    if (existingPaymentRows.length > 0) {
      paymentId = existingPaymentRows[0].id;
      await pool.execute(
        `UPDATE payments
         SET amount = ?,
             currency = 'RM',
             payment_method = 'card',
             provider = 'stripe',
             provider_transaction_id = ?,
             payment_status = 'pending',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [Number(booking.price), paymentIntent.id, paymentId]
      );
    } else {
      const [insertResult] = await pool.execute(
        `INSERT INTO payments
         (booking_id, amount, currency, payment_method, provider, provider_transaction_id, payment_status)
         VALUES (?, ?, 'RM', 'card', 'stripe', ?, 'pending')`,
        [booking_id, Number(booking.price), paymentIntent.id]
      );
      paymentId = insertResult.insertId;
    }

    return res.status(200).json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      paymentId,
    });
  } catch (error) {
    return next(error);
  }
};

const confirmPayment = async (req, res, next) => {
  try {
    const { booking_id, stripe_transaction_id } = req.body;
    const userId = req.user.id;

    if (!hasConfiguredStripeSecret()) {
      return res.status(503).json({
        success: false,
        message: 'Stripe secret key is not configured',
      });
    }

    if (!booking_id || !stripe_transaction_id) {
      return res.status(422).json({
        success: false,
        message: 'Booking ID and transaction ID are required',
      });
    }

    const [bookings] = await pool.execute(
      `SELECT b.id, b.user_id FROM bookings b WHERE b.id = ? LIMIT 1`,
      [booking_id]
    );

    if (bookings.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (req.user.role !== 'admin' && bookings[0].user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to confirm this payment',
      });
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(stripe_transaction_id);

    if (!paymentIntent || paymentIntent.status !== 'succeeded') {
      return res.status(422).json({
        success: false,
        message: 'Payment has not been completed on Stripe',
      });
    }

    if (String(paymentIntent.metadata?.booking_id || '') !== String(booking_id)) {
      return res.status(422).json({
        success: false,
        message: 'Payment intent does not match this booking',
      });
    }

    const [bookingData] = await pool.execute(
      `SELECT b.id, c.price FROM bookings b
       INNER JOIN classes c ON c.id = b.class_id
       WHERE b.id = ? LIMIT 1`,
      [booking_id]
    );

    if (bookingData.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const [existingPaymentRows] = await pool.execute(
      `SELECT id, payment_status
       FROM payments
       WHERE booking_id = ?
       LIMIT 1`,
      [booking_id]
    );

    let paymentId;

    if (existingPaymentRows.length > 0) {
      const existingPayment = existingPaymentRows[0];

      if (existingPayment.payment_status === 'paid') {
        return res.status(200).json({
          success: true,
          message: 'Payment already confirmed',
          data: { id: existingPayment.id },
        });
      }

      await pool.execute(
        `UPDATE payments
         SET amount = ?,
             currency = 'RM',
             payment_method = ?,
             provider = ?,
             provider_transaction_id = ?,
             payment_status = 'paid',
             paid_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [bookingData[0].price, 'card', 'stripe', stripe_transaction_id, existingPayment.id]
      );

      paymentId = existingPayment.id;
    } else {
      const [result] = await pool.execute(
        `INSERT INTO payments
        (booking_id, amount, currency, payment_method, provider, provider_transaction_id, payment_status, paid_at)
        VALUES (?, ?, 'RM', ?, ?, ?, 'paid', CURRENT_TIMESTAMP)`,
        [booking_id, bookingData[0].price, 'card', 'stripe', stripe_transaction_id]
      );

      paymentId = result.insertId;
    }

    return res.status(200).json({
      success: true,
      message: 'Payment confirmed successfully',
      data: { id: paymentId },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllPayments,
  getPaymentById,
  createPayment,
  updatePayment,
  deletePayment,
  getStripePublishableKey,
  createPaymentIntent,
  confirmPayment,
};
