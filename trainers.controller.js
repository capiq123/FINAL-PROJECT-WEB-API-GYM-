const { pool } = require('../../config/db');
const {
  validateCreateTrainer,
  validateUpdateTrainer,
} = require('./trainers.validation');

const getAllTrainers = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT t.id, t.user_id, u.full_name, u.email, t.specialization, t.bio, t.hourly_rate,
              t.experience_years, t.created_at, t.updated_at
       FROM trainers t
       INNER JOIN users u ON u.id = t.user_id
       ORDER BY t.id DESC`
    );

    return res.status(200).json({
      success: true,
      message: 'Trainers fetched successfully',
      data: rows,
    });
  } catch (error) {
    return next(error);
  }
};

const getTrainerById = async (req, res, next) => {
  try {
    const trainerId = Number(req.params.id);

    if (!trainerId || trainerId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid trainer id' });
    }

    const [rows] = await pool.execute(
      `SELECT t.id, t.user_id, u.full_name, u.email, t.specialization, t.bio, t.hourly_rate,
              t.experience_years, t.created_at, t.updated_at
       FROM trainers t
       INNER JOIN users u ON u.id = t.user_id
       WHERE t.id = ?
       LIMIT 1`,
      [trainerId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Trainer not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Trainer fetched successfully',
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
};

const createTrainer = async (req, res, next) => {
  try {
    const validationError = validateCreateTrainer(req.body);
    if (validationError) {
      return res.status(422).json({ success: false, message: validationError });
    }

    const { user_id, specialization, bio, hourly_rate, experience_years } = req.body;

    const [users] = await pool.execute(
      'SELECT id, role FROM users WHERE id = ? LIMIT 1',
      [user_id]
    );

    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (users[0].role === 'admin') {
      return res.status(422).json({
        success: false,
        message: 'Admin account cannot be converted to trainer profile',
      });
    }

    if (users[0].role !== 'trainer') {
      await pool.execute('UPDATE users SET role = ? WHERE id = ?', ['trainer', user_id]);
    }

    const [existing] = await pool.execute(
      'SELECT id FROM trainers WHERE user_id = ? LIMIT 1',
      [user_id]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Trainer profile already exists for this user',
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO trainers (user_id, specialization, bio, hourly_rate, experience_years)
       VALUES (?, ?, ?, ?, ?)`,
      [
        user_id,
        specialization,
        bio || null,
        hourly_rate !== undefined ? Number(hourly_rate) : null,
        experience_years !== undefined ? Number(experience_years) : 0,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Trainer created successfully',
      data: { id: result.insertId },
    });
  } catch (error) {
    return next(error);
  }
};

const updateTrainer = async (req, res, next) => {
  try {
    const trainerId = Number(req.params.id);
    if (!trainerId || trainerId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid trainer id' });
    }

    const validationError = validateUpdateTrainer(req.body);
    if (validationError) {
      return res.status(422).json({ success: false, message: validationError });
    }

    const [existing] = await pool.execute('SELECT id FROM trainers WHERE id = ? LIMIT 1', [
      trainerId,
    ]);

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Trainer not found' });
    }

    const fields = [];
    const values = [];

    Object.entries(req.body).forEach(([key, value]) => {
      fields.push(`${key} = ?`);
      if (key === 'hourly_rate' || key === 'experience_years') {
        values.push(Number(value));
      } else {
        values.push(value);
      }
    });

    values.push(trainerId);

    await pool.execute(
      `UPDATE trainers SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      values
    );

    return res.status(200).json({
      success: true,
      message: 'Trainer updated successfully',
    });
  } catch (error) {
    return next(error);
  }
};

const deleteTrainer = async (req, res, next) => {
  try {
    const trainerId = Number(req.params.id);

    if (!trainerId || trainerId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid trainer id' });
    }

    const [result] = await pool.execute('DELETE FROM trainers WHERE id = ?', [trainerId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Trainer not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Trainer deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllTrainers,
  getTrainerById,
  createTrainer,
  updateTrainer,
  deleteTrainer,
};
