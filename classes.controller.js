const { pool } = require('../../config/db');
const { validateCreateClass, validateUpdateClass } = require('./classes.validation');

const getAllClasses = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT c.*, t.specialization, u.full_name AS trainer_name
       FROM classes c
       INNER JOIN trainers t ON t.id = c.trainer_id
       INNER JOIN users u ON u.id = t.user_id
       ORDER BY c.start_time ASC`
    );

    return res.status(200).json({
      success: true,
      message: 'Classes fetched successfully',
      data: rows,
    });
  } catch (error) {
    return next(error);
  }
};

const getClassById = async (req, res, next) => {
  try {
    const classId = Number(req.params.id);

    if (!classId || classId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid class id' });
    }

    const [rows] = await pool.execute('SELECT * FROM classes WHERE id = ? LIMIT 1', [classId]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Class fetched successfully',
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
};

const createClass = async (req, res, next) => {
  try {
    const validationError = validateCreateClass(req.body);
    if (validationError) {
      return res.status(422).json({ success: false, message: validationError });
    }

    const {
      trainer_id,
      title,
      description,
      class_type,
      capacity,
      start_time,
      end_time,
      location,
      price,
      status,
    } = req.body;

    const [trainer] = await pool.execute('SELECT id FROM trainers WHERE id = ? LIMIT 1', [trainer_id]);

    if (trainer.length === 0) {
      return res.status(404).json({ success: false, message: 'Trainer not found' });
    }

    const [result] = await pool.execute(
      `INSERT INTO classes
      (trainer_id, title, description, class_type, capacity, start_time, end_time, location, price, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        trainer_id,
        title,
        description || null,
        class_type,
        Number(capacity),
        start_time,
        end_time,
        location,
        Number(price),
        status || 'scheduled',
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Class created successfully',
      data: { id: result.insertId },
    });
  } catch (error) {
    return next(error);
  }
};

const updateClass = async (req, res, next) => {
  try {
    const classId = Number(req.params.id);

    if (!classId || classId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid class id' });
    }

    const validationError = validateUpdateClass(req.body);
    if (validationError) {
      return res.status(422).json({ success: false, message: validationError });
    }

    const [existing] = await pool.execute('SELECT * FROM classes WHERE id = ? LIMIT 1', [classId]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    if (req.body.trainer_id) {
      const [trainer] = await pool.execute('SELECT id FROM trainers WHERE id = ? LIMIT 1', [
        req.body.trainer_id,
      ]);

      if (trainer.length === 0) {
        return res.status(404).json({ success: false, message: 'Trainer not found' });
      }
    }

    const mergedStartTime = req.body.start_time || existing[0].start_time;
    const mergedEndTime = req.body.end_time || existing[0].end_time;

    if (new Date(mergedEndTime) <= new Date(mergedStartTime)) {
      return res.status(422).json({
        success: false,
        message: 'end_time must be after start_time',
      });
    }

    const fields = [];
    const values = [];

    Object.entries(req.body).forEach(([key, value]) => {
      fields.push(`${key} = ?`);

      if (key === 'capacity' || key === 'trainer_id') {
        values.push(Number(value));
      } else if (key === 'price') {
        values.push(Number(value));
      } else {
        values.push(value);
      }
    });

    values.push(classId);

    await pool.execute(
      `UPDATE classes SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      values
    );

    return res.status(200).json({
      success: true,
      message: 'Class updated successfully',
    });
  } catch (error) {
    return next(error);
  }
};

const deleteClass = async (req, res, next) => {
  try {
    const classId = Number(req.params.id);

    if (!classId || classId <= 0) {
      return res.status(422).json({ success: false, message: 'Invalid class id' });
    }

    const [result] = await pool.execute('DELETE FROM classes WHERE id = ?', [classId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Class deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllClasses,
  getClassById,
  createClass,
  updateClass,
  deleteClass,
};
