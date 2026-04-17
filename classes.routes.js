const express = require('express');

const authMiddleware = require('../../middlewares/auth.middleware');
const {
  getAllClasses,
  getClassById,
  createClass,
  updateClass,
  deleteClass,
} = require('./classes.controller');

const router = express.Router();

router.use(authMiddleware);

router.get('/', getAllClasses);
router.get('/:id', getClassById);
router.post('/', createClass);
router.patch('/:id', updateClass);
router.delete('/:id', deleteClass);

module.exports = router;
