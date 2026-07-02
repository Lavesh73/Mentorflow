import jwt from 'jsonwebtoken';

/**
 * Generate a JWT token for a user.
 * @param {string} id - User's MongoDB ObjectId
 * @param {string} role - User's role (student, mentor, admin)
 * @returns {string} Signed JWT token
 */
const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

export default generateToken;
