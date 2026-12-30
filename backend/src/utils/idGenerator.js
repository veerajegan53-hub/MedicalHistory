const crypto = require('crypto');

/**
 * Generates a human-readable display ID, e.g. MM-2026-9F3K7Q
 * Uniqueness is enforced at the database level (UNIQUE constraint on display_id);
 * callers should retry on a unique-violation error (Postgres code 23505).
 */
function generateDisplayId(prefix) {
  const year = new Date().getFullYear();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${year}-${random}`;
}

/**
 * Generates a secure, opaque QR identifier.
 * This value carries NO medical information - it is only a lookup key.
 */
function generateSecureQrIdentifier() {
  return crypto.randomBytes(24).toString('base64url');
}

module.exports = { generateDisplayId, generateSecureQrIdentifier };
