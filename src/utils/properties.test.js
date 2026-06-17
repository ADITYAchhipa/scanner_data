import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fc from 'fast-check';
import { encryptMessage, ValidationError, PayloadTooLargeError } from './encrypt.js';
import {
  decryptMessage,
  PayloadError,
  DecryptionError,
  ExpiredError,
  AlreadyReadError,
} from './decrypt.js';
import { generateFilename } from './filename.js';

const LOCALSTORAGE_KEY = 'qr-messenger-read-messages';

describe('Property-Based Tests', () => {
  describe('Property 1: Encryption round-trip', () => {
    /**
     * Validates: Requirements 1.1, 1.2, 5.2, 6.1
     *
     * For any valid non-empty message string and non-empty password string,
     * encrypting the message with the password and then decrypting the resulting
     * payload with the same password SHALL produce the original message unchanged.
     */
    it('encrypt then decrypt yields original message for any valid inputs', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          (message, password) => {
            const encrypted = encryptMessage(message, password);
            const result = decryptMessage(encrypted, password);
            expect(result.message).toBe(message);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 2: Input validation rejects whitespace', () => {
    /**
     * Validates: Requirements 1.4, 1.5
     *
     * For any message that is empty or composed entirely of whitespace,
     * OR any password that is empty or composed entirely of whitespace,
     * the encrypt function SHALL throw a validation error.
     */
    it('throws ValidationError for empty or whitespace-only message', () => {
      fc.assert(
        fc.property(
          fc.stringMatching(/^[\s]*$/),
          (whitespaceMessage) => {
            expect(() => encryptMessage(whitespaceMessage, 'validpassword')).toThrow(
              ValidationError
            );
          }
        ),
        { numRuns: 100 }
      );
    });

    it('throws ValidationError for empty or whitespace-only password', () => {
      fc.assert(
        fc.property(
          fc.stringMatching(/^[\s]*$/),
          (whitespacePassword) => {
            expect(() => encryptMessage('valid message', whitespacePassword)).toThrow(
              ValidationError
            );
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 3: Wrong password fails decryption', () => {
    /**
     * Validates: Requirements 5.4
     *
     * For any valid message and two distinct passwords,
     * encrypting with one and decrypting with the other SHALL throw DecryptionError.
     */
    it('decryption with wrong password throws DecryptionError', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          (message, pw1, pw2) => {
            fc.pre(pw1 !== pw2);
            const encrypted = encryptMessage(message, pw1);
            expect(() => decryptMessage(encrypted, pw2)).toThrow(DecryptionError);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 4: Invalid payload format rejected', () => {
    /**
     * Validates: Requirements 4.4
     *
     * For any string that is not valid JSON with version+data fields,
     * decryptMessage should throw PayloadError.
     */
    it('throws PayloadError for arbitrary non-JSON strings', () => {
      fc.assert(
        fc.property(
          fc.string().filter((s) => {
            try {
              const parsed = JSON.parse(s);
              // Exclude strings that happen to be valid payloads
              return !(
                parsed &&
                typeof parsed === 'object' &&
                !Array.isArray(parsed) &&
                parsed.version !== undefined &&
                parsed.version !== null &&
                parsed.data
              );
            } catch {
              return true; // Not valid JSON - good for testing
            }
          }),
          (invalidPayload) => {
            expect(() => decryptMessage(invalidPayload, 'anypassword')).toThrow(PayloadError);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('throws PayloadError for valid JSON without required fields', () => {
      fc.assert(
        fc.property(
          fc.record({
            foo: fc.string(),
            bar: fc.integer(),
          }),
          (obj) => {
            const payload = JSON.stringify(obj);
            expect(() => decryptMessage(payload, 'anypassword')).toThrow(PayloadError);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 5: Payload size validation', () => {
    /**
     * Validates: Requirements 2.3
     *
     * Generate large messages that produce payloads > 2953 bytes.
     * encryptMessage should throw PayloadTooLargeError.
     */
    it('throws PayloadTooLargeError for messages that produce oversized payloads', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 2500, max: 5000 }),
          (n) => {
            const largeMessage = 'A'.repeat(n);
            expect(() => encryptMessage(largeMessage, 'password')).toThrow(PayloadTooLargeError);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 7: Expired messages rejected', () => {
    /**
     * Validates: Requirements 8.2, 8.3
     *
     * For any message encrypted with a past expiry date,
     * decryption should throw ExpiredError.
     */
    it('throws ExpiredError for messages with past expiry', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          fc.date({ max: new Date(Date.now() - 1000) }),
          (message, password, pastDate) => {
            const encrypted = encryptMessage(message, password, {
              expiry: pastDate.toISOString(),
            });
            expect(() => decryptMessage(encrypted, password)).toThrow(ExpiredError);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 8: One-time read enforced', () => {
    /**
     * Validates: Requirements 9.3
     *
     * Encrypt with oneTimeRead, decrypt once (succeeds),
     * decrypt again (throws AlreadyReadError).
     */
    beforeEach(() => {
      localStorage.clear();
    });

    afterEach(() => {
      localStorage.clear();
    });

    it('second decryption of one-time-read message throws AlreadyReadError', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          (message, password) => {
            // Clear localStorage for each test case
            localStorage.clear();

            const encrypted = encryptMessage(message, password, { oneTimeRead: true });

            // First decryption succeeds
            const result = decryptMessage(encrypted, password);
            expect(result.message).toBe(message);

            // Second decryption throws AlreadyReadError
            expect(() => decryptMessage(encrypted, password)).toThrow(AlreadyReadError);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 9: Metadata round-trip', () => {
    /**
     * Validates: Requirements 10.1, 10.2
     *
     * For any sender string, encrypt with sender option,
     * decrypt should return that sender and a valid createdAt.
     */
    it('decrypted result contains sender and valid createdAt', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          (message, password, sender) => {
            const encrypted = encryptMessage(message, password, { sender });
            const result = decryptMessage(encrypted, password);
            expect(result.sender).toBe(sender);
            expect(result.createdAt).toBeDefined();
            // Verify createdAt is a valid ISO timestamp
            const parsedDate = new Date(result.createdAt);
            expect(parsedDate.getTime()).not.toBeNaN();
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 10: Integrity verification', () => {
    /**
     * Validates: Requirements 11.1, 11.2
     *
     * For any message encrypted with includeIntegrity,
     * decrypt should return integrityValid=true.
     */
    it('decrypted result has integrityValid=true for unmodified messages', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
          (message, password) => {
            const encrypted = encryptMessage(message, password, { includeIntegrity: true });
            const result = decryptMessage(encrypted, password);
            expect(result.integrityValid).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 11: Download filename contains timestamp', () => {
    /**
     * Validates: Requirements 3.2
     *
     * For any Date, generateFilename should contain year, month, day,
     * hour, minute, second from that date.
     */
    it('filename contains all date components', () => {
      fc.assert(
        fc.property(
          fc.date({ min: new Date('2000-01-01'), max: new Date('2099-12-31') }),
          (date) => {
            const filename = generateFilename(date);
            const year = String(date.getFullYear());
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            const seconds = String(date.getSeconds()).padStart(2, '0');

            expect(filename).toContain(year);
            expect(filename).toContain(month);
            expect(filename).toContain(day);
            expect(filename).toContain(hours);
            expect(filename).toContain(minutes);
            expect(filename).toContain(seconds);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
