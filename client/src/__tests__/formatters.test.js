import { describe, it, expect } from 'vitest';
import { formatCurrency, formatDate, formatDateTime } from '../utils/formatters';

describe('Frontend Formatters', () => {
  it('formats currency with default LKR', () => {
    expect(formatCurrency(1250)).toBe('Rs. 1,250.00');
  });

  it('formats currency gracefully when amount is 0 or undefined', () => {
    expect(formatCurrency(0)).toBe('Rs. 0.00');
    expect(formatCurrency(undefined)).toBe('Rs. 0.00');
  });

  it('formats date correctly', () => {
    const formatted = formatDate('2026-05-15T10:00:00.000Z');
    expect(formatted).toContain('May 15, 2026');
  });

  it('returns hyphen for invalid date', () => {
    expect(formatDate(null)).toBe('-');
    expect(formatDate('invalid-date')).toBe('-');
  });
});
