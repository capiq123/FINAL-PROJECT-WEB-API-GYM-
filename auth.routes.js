const express = require('express');

const { register, login } = require('./auth.controller');
const { validateRegister, validateLogin } = require('./auth.validation');
const validateMiddleware = require('../../middlewares/validate.middleware');

const router = express.Router();

router.post('/register', validateMiddleware(validateRegister), register);
router.post('/login', validateMiddleware(validateLogin), login);

module.exports = router;
