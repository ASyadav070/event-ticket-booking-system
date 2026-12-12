import { describe, it, expect } from 'vitest';
import {
  validatePasswordComplexity,
  hashPassword,
  comparePassword,
} from '../../src/utils/password';

describe('Password utilities (OD-03, FR-18)', () => {
  describe('validatePasswordComplexity', () => {
    it('accepts a valid password meeting all complexity rules', () => {
      expect(validatePasswordComplexity('ValidPass1!')).toBe(true);
    });

    it('rejects passwords shorter than 8 characters', () => {
      expect(validatePasswordComplexity('Val1!a')).toBe(false);
    });

    it('rejects passwords without an uppercase letter', () => {
      expect(validatePasswordComplexity('validpass1!')).toBe(false);
    });

    it('rejects passwords without a lowercase letter', () => {
      expect(validatePasswordComplexity('VALIDPASS1!')).toBe(false);
    });

    it('rejects passwords without a number', () => {
      expect(validatePasswordComplexity('ValidPass!')).toBe(false);
    });

    it('rejects passwords without a special character', () => {
      expect(validatePasswordComplexity('ValidPass1')).toBe(false);
    });
  });

  describe('hashPassword & comparePassword', () => {
    it('hashes a password and verifies it against the plaintext', async () => {
      const plaintext = 'SecurePass123!';
      const hash = await hashPassword(plaintext);

      expect(hash).not.toBe(plaintext);
      expect(hash.startsWith('$2')).toBe(true);
      await expect(comparePassword(plaintext, hash)).resolves.toBe(true);
      await expect(comparePassword('WrongPass123!', hash)).resolves.toBe(false);
    });
  });
});
