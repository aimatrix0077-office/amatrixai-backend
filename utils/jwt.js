/**
 * AmatrixAI — JWT Utility
 */

const jwt = require('jsonwebtoken');

const JWT_SECRET          = process.env.JWT_SECRET || 'amatrixai_default_secret_change_me';
const JWT_EXPIRES_IN      = process.env.JWT_EXPIRES_IN || '7d';
const REFRESH_SECRET      = process.env.JWT_REFRESH_SECRET || 'amatrixai_refresh_secret';
const REFRESH_EXPIRES_IN  = process.env.JWT_REFRESH_EXPIRES_IN || '30d';

/**
 * Generate access token (short-lived)
 */
function generateAccessToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Generate refresh token (long-lived)
 */
function generateRefreshToken(payload) {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: REFRESH_EXPIRES_IN });
}

/**
 * Verify access token
 */
function verifyAccessToken(token) {
  try {
    return { valid: true, decoded: jwt.verify(token, JWT_SECRET) };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

/**
 * Verify refresh token
 */
function verifyRefreshToken(token) {
  try {
    return { valid: true, decoded: jwt.verify(token, REFRESH_SECRET) };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

/**
 * Generate both tokens at once
 */
function generateTokenPair(userId, email, role = 'user') {
  const payload = { uid: userId, email, role };
  return {
    accessToken:  generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  generateTokenPair,
};
