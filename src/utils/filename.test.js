import { describe, it, expect } from 'vitest';
import { generateFilename } from './filename.js';

describe('generateFilename', () => {
  it('produces correct format for midnight date', () => {
    const date = new Date(2025, 0, 1, 0, 0, 0); // Jan 1, 2025, 00:00:00
    const result = generateFilename(date);
    expect(result).toBe('secret-qr-2025-01-01-000000.png');
  });

  it('produces correct format for noon date', () => {
    const date = new Date(2025, 5, 15, 12, 30, 45); // Jun 15, 2025, 12:30:45
    const result = generateFilename(date);
    expect(result).toBe('secret-qr-2025-06-15-123045.png');
  });

  it('pads single-digit month correctly', () => {
    const date = new Date(2025, 0, 15, 10, 20, 30); // January (month 0 → "01")
    const result = generateFilename(date);
    expect(result).toContain('-01-');
  });

  it('pads single-digit day correctly', () => {
    const date = new Date(2025, 11, 5, 10, 20, 30); // Dec 5
    const result = generateFilename(date);
    expect(result).toContain('-05-');
  });

  it('pads single-digit hour correctly', () => {
    const date = new Date(2025, 5, 15, 3, 20, 30); // 03:20:30
    const result = generateFilename(date);
    expect(result).toContain('-032030.png');
  });

  it('output ends with .png', () => {
    const date = new Date(2025, 6, 20, 14, 55, 59);
    const result = generateFilename(date);
    expect(result).toMatch(/\.png$/);
  });

  it('output starts with "secret-qr-"', () => {
    const date = new Date(2025, 6, 20, 14, 55, 59);
    const result = generateFilename(date);
    expect(result).toMatch(/^secret-qr-/);
  });

  it('handles end-of-year edge case', () => {
    const date = new Date(2025, 11, 31, 23, 59, 59); // Dec 31, 23:59:59
    const result = generateFilename(date);
    expect(result).toBe('secret-qr-2025-12-31-235959.png');
  });
});
