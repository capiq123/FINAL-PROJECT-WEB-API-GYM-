const validateRegister = (payload) => {
  const { full_name, email, password } = payload;

  if (!full_name || !email || !password) {
    return 'full_name, email, and password are required';
  }

  return null;
};

const validateLogin = (payload) => {
  const { email, password } = payload;

  if (!email || !password) {
    return 'email and password are required';
  }

  return null;
};

module.exports = {
  validateRegister,
  validateLogin,
};
