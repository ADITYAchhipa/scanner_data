import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { encryptMessage } from './encrypt.js';
import {
  decryptMessage,
  PayloadError,
  DecryptionError,
  ExpiredError,
  AlreadyReadError,
} from './decrypt.js';

const LOCALSTORAGE_KEY = 'qr-messenger-read-messages';

describe('decryptMessage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('payload format validation (PayloadError)', () => {
    it('throws PayloadError for non-JSON string', () => {
      expect(() => decryptMessage('not json', 'pass')).toThrow(PayloadError);
    });

    it('throws PayloadError for JSON without version field', () => {
      const payload = JSON.stringify({ data: 'somedata' });
      expect(() => decryptMessage(payload, 'pass')).toThrow(PayloadError);
    });

    it('throws PayloadError for JSON without data field', () => {
      const payload = JSON.stringify({ version: 1 });
      expect(() => decryptMessage(payload, 'pass')).toThrow(PayloadError);
    });

    it('throws PayloadError for empty string', () => {
      expect(() => decryptMessage('', 'pass')).toThrow(PayloadError);
    });

    it('throws PayloadError for JSON array', () => {
      expect(() => decryptMessage('[1,2,3]', 'pass')).toThrow(PayloadError);
    });
  });

  describe('wrong password (DecryptionError)', () => {
    it('throws DecryptionError when password is wrong', () => {
      const encrypted = encryptMessage('hello', 'correctpassword');
      expect(() => decryptMessage(encrypted, 'wrongpassword')).toThrow(DecryptionError);
    });

    it('throws DecryptionError with descriptive message', () => {
      const encrypted = encryptMessage('hello', 'correctpassword');
      expect(() => decryptMessage(encrypted, 'wrongpassword')).toThrow('incorrect password');
    });
  });

  describe('expiry check (ExpiredError)', () => {
    it('throws ExpiredError for messages with past expiry', () => {
      const pastDate = new Date(Date.now() - 60000).toISOString(); // 1 minute ago
      const encrypted = encryptMessage('hello', 'pass', { expiry: pastDate });
      expect(() => decryptMessage(encrypted, 'pass')).toThrow(ExpiredError);
    });

    it('does not throw for messages with future expiry', () => {
      const futureDate = new Date(Date.now() + 3600000).toISOString(); // 1 hour from now
      const encrypted = encryptMessage('hello', 'pass', { expiry: futureDate });
      const result = decryptMessage(encrypted, 'pass');
      expect(result.message).toBe('hello');
    });
  });

  describe('one-time-read check (AlreadyReadError)', () => {
    it('throws AlreadyReadError if messageId already in localStorage', () => {
      const encrypted = encryptMessage('secret', 'pass', { oneTimeRead: true });
      // First read should succeed
      const result = decryptMessage(encrypted, 'pass');
      expect(result.message).toBe('secret');

      // Second read should throw AlreadyReadError
      expect(() => decryptMessage(encrypted, 'pass')).toThrow(AlreadyReadError);
    });

    it('stores messageId in localStorage after first read', () => {
      const encrypted = encryptMessage('secret', 'pass', { oneTimeRead: true });
      decryptMessage(encrypted, 'pass');

      const stored = JSON.parse(localStorage.getItem(LOCALSTORAGE_KEY));
      expect(stored).toBeInstanceOf(Array);
      expect(stored.length).toBe(1);
    });
  });

  describe('integrity verification', () => {
    it('returns integrityValid=true for unmodified messages', () => {
      const encrypted = encryptMessage('hello world', 'pass', { includeIntegrity: true });
      const result = decryptMessage(encrypted, 'pass');
      expect(result.integrityValid).toBe(true);
    });

    it('returns integrityValid=null when hash is not included', () => {
      const encrypted = encryptMessage('hello world', 'pass');
      const result = decryptMessage(encrypted, 'pass');
      expect(result.integrityValid).toBeNull();
    });
  });

  describe('successful decryption (DecryptResult)', () => {
    it('returns the original message', () => {
      const encrypted = encryptMessage('Hello World', 'mypassword');
      const result = decryptMessage(encrypted, 'mypassword');
      expect(result.message).toBe('Hello World');
    });

    it('returns sender and createdAt when included', () => {
      const encrypted = encryptMessage('hello', 'pass', { sender: 'Alice' });
      const result = decryptMessage(encrypted, 'pass');
      expect(result.sender).toBe('Alice');
      expect(result.createdAt).toBeDefined();
      expect(() => new Date(result.createdAt)).not.toThrow();
    });

    it('returns undefined sender when not included', () => {
      const encrypted = encryptMessage('hello', 'pass');
      const result = decryptMessage(encrypted, 'pass');
      expect(result.sender).toBeUndefined();
    });

    it('handles messages with special characters', () => {
      const message = 'Hello 🌍! Special chars: <>&"\' \n\t';
      const encrypted = encryptMessage(message, 'pass');
      const result = decryptMessage(encrypted, 'pass');
      expect(result.message).toBe(message);
    });

    it('returns all metadata in a complete message', () => {
      const futureDate = new Date(Date.now() + 3600000).toISOString();
      const encrypted = encryptMessage('full message', 'pass', {
        sender: 'Bob',
        expiry: futureDate,
        includeIntegrity: true,
        oneTimeRead: true,
      });
      const result = decryptMessage(encrypted, 'pass');
      expect(result.message).toBe('full message');
      expect(result.sender).toBe('Bob');
      expect(result.createdAt).toBeDefined();
      expect(result.integrityValid).toBe(true);
    });
  });
});
