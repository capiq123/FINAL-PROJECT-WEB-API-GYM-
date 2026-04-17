const validateMiddleware = (validatorFn) => (req, res, next) => {
  const validationError = validatorFn(req.body);

  if (validationError) {
    return res.status(422).json({
      success: false,
      message: validationError,
    });
  }

  return next();
};

module.exports = validateMiddleware;
