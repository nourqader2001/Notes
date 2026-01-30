const Joi = require("joi");
// Validation schema for user data
const validateUser = (user) => {
  const schema = Joi.object({
    name: Joi.string().min(3).max(70).required(), // Name is required, between 3 and 70 characters
    email: Joi.string().email().required(), // Valid email is required
    phone: Joi.string().pattern(/^\+?\d{7,15}$/).optional(), // Phone is optional, must be valid format if provided
  });

  const { error } = schema.validate(user, { abortEarly: false });
  return error ? { valid: false, errors: error.details } : { valid: true };
};

module.exports = { validateUser };
