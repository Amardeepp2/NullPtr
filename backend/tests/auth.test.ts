import { describe, it, expect } from 'vitest';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

describe('Auth Password Hashing & Security', () => {
  it('should hash password and verify with bcrypt correctly', async () => {
    const rawPass = 'StudentSecurePassword123!';
    const hash = await bcrypt.hash(rawPass, 10);

    expect(hash).not.toBe(rawPass);
    expect(await bcrypt.compare(rawPass, hash)).toBe(true);
    expect(await bcrypt.compare('WrongPassword', hash)).toBe(false);
  });

  it('should generate 6-digit OTP codes securely', () => {
    for (let i = 0; i < 20; i++) {
      const otp = crypto.randomInt(100000, 1000000).toString();
      expect(otp).toHaveLength(6);
      expect(parseInt(otp, 10)).toBeGreaterThanOrEqual(100000);
      expect(parseInt(otp, 10)).toBeLessThan(1000000);
    }
  });

  it('should hash OTP deterministically with SHA-256', () => {
    const otp = '849201';
    const hash1 = crypto.createHash('sha256').update(otp).digest('hex');
    const hash2 = crypto.createHash('sha256').update(otp).digest('hex');
    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64);
  });
});

