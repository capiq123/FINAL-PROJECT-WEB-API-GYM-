const { pool } = require('../../config/db');
const { sendBookingConfirmationEmail } = require('../../services/email.service');

const getAllBookings = async (req, res, next) => {
  try {
    let query =
      `SELECT b.*, c.title AS class_title, c.start_time, c.end_time, c.location
       FROM bookings b
       INNER JOIN classes c ON c.id = b.class_id`;
    const values = [];

    if (req.user.role !== 'admin') {
      query += ' WHERE b.user_id = ?';
      values.push(req.user.id);
    }

    query += ' ORDER BY b.id DESC';

    const [rows] = await pool.execute(query, values);

    return res.status(200).json({
      success: true,
      message: 'Bookings fetched successfully',
      data: rows,
    });
  } catch (error) {
    return next(error);
  }
};

const getBookingById = async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);

    if (!bookingId || bookingId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid booking id' });
    }

    const [rows] = await pool.execute(
      `SELECT b.*, c.title AS class_title, c.start_time, c.end_time, c.location
       FROM bookings b
       INNER JOIN classes c ON c.id = b.class_id
       WHERE b.id = ?
       LIMIT 1`,
      [bookingId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const booking = rows[0];

    if (req.user.role !== 'admin' && booking.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to access this booking',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Booking fetched successfully',
      data: booking,
    });
  } catch (error) {
    return next(error);
  }
};

const createBooking = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    const classId = Number(req.body.class_id);
    const userId = req.user.id;

    await connection.beginTransaction();

    const [classRows] = await connection.execute(
      'SELECT id, title, location, capacity, status, start_time, price FROM classes WHERE id = ? LIMIT 1 FOR UPDATE',
      [classId]
    );

    if (classRows.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    const classData = classRows[0];

    if (classData.status !== 'scheduled') {
      await connection.rollback();
      connection.release();
      return res.status(422).json({
        success: false,
        message: 'This class is not open for booking',
      });
    }

    if (new Date(classData.start_time) < new Date()) {
      await connection.rollback();
      connection.release();
      return res.status(422).json({
        success: false,
        message: 'Cannot book a class that has already started',
      });
    }

    const [existingBooking] = await connection.execute(
      'SELECT id FROM bookings WHERE user_id = ? AND class_id = ? LIMIT 1',
      [userId, classId]
    );

    if (existingBooking.length > 0) {
      await connection.rollback();
      connection.release();
      return res.status(409).json({
        success: false,
        message: 'You have already booked this class',
      });
    }

    const [countRows] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM bookings
       WHERE class_id = ?
       AND booking_status IN ('booked', 'attended', 'no_show')`,
      [classId]
    );

    const bookedCount = Number(countRows[0].total);

    if (bookedCount >= Number(classData.capacity)) {
      await connection.rollback();
      connection.release();
      return res.status(409).json({
        success: false,
        message: 'Class is full. No available slot.',
      });
    }

    const [result] = await connection.execute(
      'INSERT INTO bookings (user_id, class_id, booking_status, notes) VALUES (?, ?, ?, ?)',
      [userId, classId, 'booked', req.body.notes || null]
    );

    await connection.execute(
      `INSERT INTO payments
       (booking_id, amount, currency, payment_method, provider, payment_status)
       VALUES (?, ?, 'RM', 'card', 'stripe', 'pending')`,
      [result.insertId, Number(classData.price) || 0]
    );

    await connection.commit();
    connection.release();

    const [memberRows] = await pool.execute(
      'SELECT full_name, email FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    if (memberRows.length > 0) {
      sendBookingConfirmationEmail({
        toEmail: memberRows[0].email,
        memberName: memberRows[0].full_name,
        classTitle: classData.title,
        startTime: classData.start_time,
        location: classData.location,
      }).catch((mailError) => {
        console.error('Booking email failed:', mailError.message);
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: { id: result.insertId },
    });
  } catch (error) {
    await connection.rollback();
    connection.release();
    return next(error);
  }
};

const updateBooking = async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);

    if (!bookingId || bookingId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid booking id' });
    }

    const [existing] = await pool.execute('SELECT * FROM bookings WHERE id = ? LIMIT 1', [bookingId]);

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (req.user.role !== 'admin' && existing[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to update this booking',
      });
    }

    const fields = [];
    const values = [];

    Object.entries(req.body).forEach(([key, value]) => {
      fields.push(`${key} = ?`);
      values.push(value);
    });

    if (req.body.booking_status === 'cancelled') {
      fields.push('cancelled_at = CURRENT_TIMESTAMP');
    }

    values.push(bookingId);

    await pool.execute(
      `UPDATE bookings SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      values
    );

    return res.status(200).json({
      success: true,
      message: 'Booking updated successfully',
    });
  } catch (error) {
    return next(error);
  }
};

const deleteBooking = async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);

    if (!bookingId || bookingId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid booking id' });
    }

    const [existing] = await pool.execute('SELECT user_id FROM bookings WHERE id = ? LIMIT 1', [bookingId]);

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (req.user.role !== 'admin' && existing[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to delete this booking',
      });
    }

    await pool.execute('DELETE FROM bookings WHERE id = ?', [bookingId]);

    return res.status(200).json({
      success: true,
      message: 'Booking deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllBookings,
  getBookingById,
  createBooking,
  updateBooking,
  deleteBooking,
};
