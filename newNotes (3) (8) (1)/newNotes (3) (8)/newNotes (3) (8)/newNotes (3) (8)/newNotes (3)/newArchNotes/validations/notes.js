const Joi = require("joi");
// Validation schema for notes
const validateNote = (note) => {
  const schema = Joi.object({
    title: Joi.string().min(1).max(255).required(), // Title is required, max length 255
    content: Joi.string().min(1).required(), // Content is required
  });

  const { error } = schema.validate(note, { abortEarly: false }); 
  return error ? { valid: false, errors: error.details } : { valid: true };
};

module.exports = { validateNote };
