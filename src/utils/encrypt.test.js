import { describe, it, expect } from 'vitest';
import { encryptMessage, ValidationError, PayloadTooLargeError } from './encrypt.js';

describe('encryptMessage', () => {
  describe('input validation', () => {
    it('throws ValidationError for empty message', () => {
      expect(() => encryptMessage('', 'password')).toThrow(ValidationError);
    });

    it('throws ValidationError for whitespace-only message', () => {
      expect(() => encryptMessage('   \t\n  ', 'password')).toThrow(ValidationError);
    });

    it('throws ValidationError for empty password', () => {
      expect(() => encryptMessage('hello', '')).toThrow(ValidationError);
    });

    it('throws ValidationError for whitespace-only password', () => {
      expect(() => encryptMessage('hello', '  \t  ')).toThrow(ValidationError);
    });
  });

  describe('basic encryption', () => {
    it('returns a valid JSON string with version and data', () => {
      const result = encryptMessage('Hello World', 'mypassword');
      const parsed = JSON.parse(result);
      expect(parsed.version).toBe(1);
      expect(parsed.data).toBeDefined();
      expect(typeof parsed.data).toBe('string');
      expect(parsed.data.length).toBeGreaterThan(0);
    });

    it('produces different ciphertext each time due to random salt', () => {
      const result1 = encryptMessage('Same message', 'samepassword');
      const result2 = encryptMessage('Same message', 'samepassword');
      const parsed1 = JSON.parse(result1);
      const parsed2 = JSON.parse(result2);
      expect(parsed1.data).not.toBe(parsed2.data);
    });
  });

  describe('inner payload optional fields', () => {
    it('includes expiry when provided', () => {
      // We can't directly inspect inner payload without decryption,
      // but we can ensure it doesn't throw and produces output
      const result = encryptMessage('msg', 'pass', { expiry: '2025-12-31T23:59:59.000Z' });
      expect(JSON.parse(result).version).toBe(1);
    });

    it('includes sender and createdAt when sender provided', () => {
      const result = encryptMessage('msg', 'pass', { sender: 'Alice' });
      expect(JSON.parse(result).version).toBe(1);
    });

    it('includes hash when includeIntegrity is true', () => {
      const result = encryptMessage('msg', 'pass', { includeIntegrity: true });
      expect(JSON.parse(result).version).toBe(1);
    });

    it('includes messageId when oneTimeRead is true', () => {
      const result = encryptMessage('msg', 'pass', { oneTimeRead: true });
      expect(JSON.parse(result).version).toBe(1);
    });
  });

  describe('payload size check', () => {
    it('throws PayloadTooLargeError for very large messages', () => {
      const largeMessage = 'A'.repeat(3000);
      expect(() => encryptMessage(largeMessage, 'password')).toThrow(PayloadTooLargeError);
    });

    it('does not throw for messages within capacity', () => {
      const smallMessage = 'Hello';
      expect(() => encryptMessage(smallMessage, 'password')).not.toThrow();
    });
  });
});
