import CryptoJS from 'crypto-js';

/**
 * Custom error for invalid payload format (bad JSON, missing version/data).
 */
export class PayloadError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PayloadError';
  }
}

/**
 * Custom error for incorrect password (empty/malformed decrypt result).
 */
export class DecryptionError extends Error {
  constructor(message) {
    super(message);
    this.name = 'DecryptionError';
  }
}

/**
 * Custom error for messages past their expiry timestamp.
 */
export class ExpiredError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ExpiredError';
  }
}

/**
 * Custom error for one-time-read messages that have already been viewed.
 */
export class AlreadyReadError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AlreadyReadError';
  }
}

const LOCALSTORAGE_KEY = 'qr-messenger-read-messages';

/**
 * @typedef {Object} DecryptResult
 * @property {string} message - Decrypted plaintext
 * @property {string} [sender] - Sender name if included
 * @property {string} [createdAt] - Creation timestamp if included
 * @property {boolean|null} integrityValid - Whether integrity check passed (null if not included)
 */

/**
 * Decrypts a QR payload with the provided password.
 *
 * @param {string} payloadJson - Raw JSON string from QR code
 * @param {string} password - User-provided password
 * @returns {DecryptResult} Decrypted message and metadata
 * @throws {PayloadError} If payload format is invalid
 * @throws {DecryptionError} If password is incorrect
 * @throws {ExpiredError} If message has expired
 * @throws {AlreadyReadError} If one-time read already consumed
 */
export function decryptMessage(payloadJson, password) {
  // 1. Parse outer payload JSON, validate version and data fields
  let payload;
  try {
    payload = JSON.parse(payloadJson);
  } catch {
    throw new PayloadError('Invalid payload: not valid JSON');
  }

  if (!payload || typeof payload !== 'object') {
    throw new PayloadError('Invalid payload: not a JSON object');
  }

  if (payload.version === undefined || payload.version === null) {
    throw new PayloadError('Invalid payload: missing version field');
  }

  if (!payload.data) {
    throw new PayloadError('Invalid payload: missing data field');
  }

  // 2. Get ciphertext from payload
  const ciphertext = payload.data;

  // 3 & 4. Decrypt with CryptoJS AES using password string
  let plaintext;
  try {
    const decryptedBytes = CryptoJS.AES.decrypt(ciphertext, password);
    plaintext = decryptedBytes.toString(CryptoJS.enc.Utf8);
  } catch {
    throw new DecryptionError('Decryption failed: incorrect password');
  }

  if (!plaintext) {
    throw new DecryptionError('Decryption failed: incorrect password');
  }

  // 4. Parse inner payload JSON
  let inner;
  try {
    inner = JSON.parse(plaintext);
  } catch {
    throw new DecryptionError('Decryption failed: incorrect password');
  }

  // 5. Check expiry
  if (inner.expiry && Date.now() > new Date(inner.expiry).getTime()) {
    throw new ExpiredError('Message has expired');
  }

  // 6. Check one-time-read
  if (inner.messageId) {
    try {
      const readMessages = JSON.parse(localStorage.getItem(LOCALSTORAGE_KEY) || '[]');
      if (readMessages.includes(inner.messageId)) {
        throw new AlreadyReadError('Message has already been read');
      }
    } catch (e) {
      // Re-throw AlreadyReadError, but gracefully handle localStorage issues
      if (e instanceof AlreadyReadError) {
        throw e;
      }
      // localStorage unavailable (private browsing) — log warning but don't block
      console.warn('localStorage unavailable for one-time-read check');
    }
  }

  // 7. Check integrity
  let integrityValid = null;
  if (inner.hash) {
    const computedHash = CryptoJS.SHA256(inner.plaintext).toString();
    integrityValid = computedHash === inner.hash;
  }

  // 8. If oneTimeRead (messageId exists), store messageId in localStorage
  if (inner.messageId) {
    try {
      const readMessages = JSON.parse(localStorage.getItem(LOCALSTORAGE_KEY) || '[]');
      readMessages.push(inner.messageId);
      localStorage.setItem(LOCALSTORAGE_KEY, JSON.stringify(readMessages));
    } catch {
      // localStorage unavailable — log warning but don't block
      console.warn('localStorage unavailable for storing read message ID');
    }
  }

  // 9. Return DecryptResult
  return {
    message: inner.plaintext,
    sender: inner.sender,
    createdAt: inner.createdAt,
    integrityValid,
  };
}
