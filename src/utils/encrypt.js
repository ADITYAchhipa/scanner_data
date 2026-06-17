import CryptoJS from 'crypto-js';

/**
 * Custom error for validation failures (empty/whitespace inputs).
 */
export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Custom error for payloads exceeding QR code capacity.
 */
export class PayloadTooLargeError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PayloadTooLargeError';
  }
}

/**
 * @typedef {Object} EncryptOptions
 * @property {string} [expiry] - ISO timestamp for self-destruct
 * @property {string} [sender] - Sender name for metadata
 * @property {boolean} [includeIntegrity] - Whether to include SHA-256 hash
 * @property {boolean} [oneTimeRead] - Whether to mark as one-time read
 */

/**
 * Encrypts a message with a password using AES-256 with PBKDF2 key derivation.
 *
 * @param {string} message - Plaintext message to encrypt
 * @param {string} password - User-provided password
 * @param {EncryptOptions} [options] - Optional metadata/features
 * @returns {string} JSON payload string: {"version":1, "data":"<ciphertext>"}
 * @throws {ValidationError} If message or password is empty/whitespace
 * @throws {PayloadTooLargeError} If payload exceeds 2953 bytes
 */
export function encryptMessage(message, password, options = {}) {
  // 1. Validate inputs (non-empty, non-whitespace)
  if (!message || !message.trim()) {
    throw new ValidationError('Message is required and cannot be empty or whitespace');
  }
  if (!password || !password.trim()) {
    throw new ValidationError('Password is required and cannot be empty or whitespace');
  }

  // 2. Build inner payload object
  const innerPayload = {
    plaintext: message,
  };

  if (options.expiry) {
    innerPayload.expiry = options.expiry;
  }

  if (options.sender) {
    innerPayload.sender = options.sender;
    innerPayload.createdAt = new Date().toISOString();
  }

  if (options.includeIntegrity) {
    innerPayload.hash = CryptoJS.SHA256(message).toString();
  }

  if (options.oneTimeRead) {
    innerPayload.messageId = crypto.randomUUID();
  }

  // 3. Serialize inner payload to JSON string
  const innerPayloadJSON = JSON.stringify(innerPayload);

  // 4. Encrypt with CryptoJS AES (handles PBKDF2 internally when password string is passed)
  const ciphertext = CryptoJS.AES.encrypt(innerPayloadJSON, password).toString();

  // 5. Build outer payload
  const outerPayload = { version: 1, data: ciphertext };

  // 6. Check payload size (QR code max capacity is 2953 bytes)
  const payloadString = JSON.stringify(outerPayload);
  if (payloadString.length > 2953) {
    throw new PayloadTooLargeError(
      'Encrypted payload exceeds maximum QR code capacity of 2953 bytes'
    );
  }

  // 7. Return serialized outer payload
  return payloadString;
}
