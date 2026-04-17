const express = require('express');

const authMiddleware = require('../../middlewares/auth.middleware');
const {
  getAllTrainers,
  getTrainerById,
  createTrainer,
  updateTrainer,
  deleteTrainer,
} = require('./trainers.controller');

const router = express.Router();

router.use(authMiddleware);

router.get('/', getAllTrainers);
router.get('/:id', getTrainerById);
router.post('/', createTrainer);
router.patch('/:id', updateTrainer);
router.delete('/:id', deleteTrainer);

module.exports = router;
