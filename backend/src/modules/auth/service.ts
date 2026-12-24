import crypto from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { emailService } from '../../lib/email.js';
import {
  AppError,
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
} from '../../utils/errors.js';
import { logger } from '../../lib/logger.js';
import { OtpPurpose, Role } from '@prisma/client';

export class AuthService {
  // Helper to hash tokens & OTPs deterministically for lookups
  private hashString(input: string): string {
    return crypto.createHash('sha256').update(input).digest('hex');
  }

  // Generate 15m access token
  public generateAccessToken(user: { id: string; role: Role }): string {
    return jwt.sign(
      { userId: user.id, role: user.role },
      env.JWT_ACCESS_SECRET,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      { expiresIn: env.JWT_ACCESS_EXPIRES_IN as any }
    );
  }

  // Create & store rotated refresh token
  public async createRefreshToken(
    userId: string,
    familyId?: string,
    userAgent?: string,
    ip?: string
  ) {
    const rawToken = crypto.randomBytes(40).toString('hex');
    const tokenHash = this.hashString(rawToken);
    const assignedFamilyId = familyId || crypto.randomUUID();

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    await prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        familyId: assignedFamilyId,
        userAgent,
        ip,
        expiresAt,
      },
    });

    return { rawToken, expiresAt };
  }

  // Register new user
  async register(data: { email: string; username: string; password: string; institute?: string }) {
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: data.email }, { username: data.username }],
      },
    });

    if (existing) {
      if (existing.email === data.email) {
        throw new ConflictError('An account with this email already exists');
      }
      throw new ConflictError('Username is already taken');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const avatarUrl = `https://api.dicebear.com/7.x/identicon/svg?seed=${data.username}`;

    const user = await prisma.user.create({
      data: {
        email: data.email,
        username: data.username,
        passwordHash,
        institute: data.institute,
        avatarUrl,
        isVerified: false,
      },
    });

    // Generate 6-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString();
    const codeHash = this.hashString(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.emailOtp.create({
      data: {
        userId: user.id,
        codeHash,
        purpose: OtpPurpose.VERIFY,
        expiresAt,
      },
    });

    // Await email dispatch so delivery issues are logged and surfaced clearly
    const emailSent = await emailService.sendOtpEmail(user.email, user.username, otp, 'VERIFY');
    if (!emailSent) {
      logger.warn({ userId: user.id, email: user.email }, 'Registration succeeded but verification email failed to send');
    }

    return {
      message: emailSent
        ? 'Registration successful. Please verify your email with the OTP sent.'
        : 'Account created, but we could not send the verification email right now. Please try Resend Code in a moment.',
      userId: user.id,
      email: user.email,
      emailSent,
    };
  }

  // Verify OTP
  async verifyOtp(email: string, otp: string) {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (user.isVerified) {
      return { message: 'Account is already verified. You can log in.' };
    }

    const codeHash = this.hashString(otp);

    // Find active OTP record
    const otpRecord = await prisma.emailOtp.findFirst({
      where: {
        userId: user.id,
        purpose: OtpPurpose.VERIFY,
        usedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      throw new BadRequestError('No pending verification code found. Please request a new one.');
    }

    if (otpRecord.attempts >= 5) {
      throw new BadRequestError('Maximum verification attempts exceeded. Please request a new OTP.');
    }

    if (new Date() > otpRecord.expiresAt) {
      throw new BadRequestError('Verification code has expired. Please request a new one.');
    }

    if (otpRecord.codeHash !== codeHash) {
      await prisma.emailOtp.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestError('Invalid verification code');
    }

    // Mark verified
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { isVerified: true },
      }),
      prisma.emailOtp.update({
        where: { id: otpRecord.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return { message: 'Email verified successfully. You may now log in.' };
  }

  // Resend OTP
  async resendOtp(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Don't leak user existence
      return { message: 'If an account exists, a new verification code has been dispatched.' };
    }

    if (user.isVerified) {
      throw new BadRequestError('Account is already verified.');
    }

    // Check cooldown: 60s
    const lastOtp = await prisma.emailOtp.findFirst({
      where: { userId: user.id, purpose: OtpPurpose.VERIFY },
      orderBy: { createdAt: 'desc' },
    });

    if (lastOtp && Date.now() - lastOtp.createdAt.getTime() < 60 * 1000) {
      const waitSeconds = Math.ceil((60 * 1000 - (Date.now() - lastOtp.createdAt.getTime())) / 1000);
      throw new BadRequestError(`Please wait ${waitSeconds} seconds before requesting another code.`);
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const codeHash = this.hashString(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.emailOtp.create({
      data: {
        userId: user.id,
        codeHash,
        purpose: OtpPurpose.VERIFY,
        expiresAt,
      },
    });

    const emailSent = await emailService.sendOtpEmail(user.email, user.username, otp, 'VERIFY');
    if (!emailSent) {
      throw new AppError(
        'We could not send the verification email right now. Please try again later.',
        503,
        'EMAIL_DELIVERY_FAILED'
      );
    }

    return { message: 'A new verification code has been sent to your email.' };
  }

  // Login
  async login(data: { email: string; password: string; userAgent?: string; ip?: string }) {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    // Account enumeration protection: use generic error
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (user.isBanned) {
      throw new ForbiddenError('This account has been suspended by administration.');
    }

    const isMatch = await bcrypt.compare(data.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.isVerified) {
      throw new ForbiddenError('Account is not verified. Please verify your email first.');
    }

    const accessToken = this.generateAccessToken({ id: user.id, role: user.role });
    const { rawToken: refreshToken, expiresAt } = await this.createRefreshToken(
      user.id,
      undefined,
      data.userAgent,
      data.ip
    );

    return {
      accessToken,
      refreshToken,
      expiresAt,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        institute: user.institute,
        avatarUrl: user.avatarUrl,
        timezone: user.timezone,
      },
    };
  }

  // Refresh Token Rotation with Reuse Detection
  async refreshTokens(rawRefreshToken: string, userAgent?: string, ip?: string) {
    const tokenHash = this.hashString(rawRefreshToken);

    const tokenRecord = await prisma.refreshToken.findFirst({
      where: { tokenHash },
      include: { user: true },
    });

    if (!tokenRecord) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    // Reuse detection: if token is already revoked, someone is attempting to reuse it!
    if (tokenRecord.revokedAt) {
      // Invalidate the entire family for security
      await prisma.refreshToken.updateMany({
        where: { familyId: tokenRecord.familyId },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedError('Refresh token reuse detected. All sessions revoked.');
    }

    if (new Date() > tokenRecord.expiresAt) {
      throw new UnauthorizedError('Refresh token expired. Please log in again.');
    }

    if (tokenRecord.user.isBanned) {
      throw new ForbiddenError('Account is suspended.');
    }

    // Revoke old token
    await prisma.refreshToken.update({
      where: { id: tokenRecord.id },
      data: { revokedAt: new Date() },
    });

    // Issue new access token and rotated refresh token within the same family
    const accessToken = this.generateAccessToken({
      id: tokenRecord.user.id,
      role: tokenRecord.user.role,
    });
    const { rawToken: newRefreshToken, expiresAt } = await this.createRefreshToken(
      tokenRecord.user.id,
      tokenRecord.familyId,
      userAgent,
      ip
    );

    return {
      accessToken,
      refreshToken: newRefreshToken,
      expiresAt,
    };
  }

  // Logout current session
  async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken) return;
    const tokenHash = this.hashString(rawRefreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  // Logout all sessions
  async logoutAll(userId: string) {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  // Forgot password
  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return { message: 'If that email is registered, password reset instructions have been dispatched.' };
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const codeHash = this.hashString(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.emailOtp.create({
      data: {
        userId: user.id,
        codeHash,
        purpose: OtpPurpose.RESET,
        expiresAt,
      },
    });

    const emailSent = await emailService.sendOtpEmail(user.email, user.username, otp, 'RESET');
    if (!emailSent) {
      logger.warn({ userId: user.id, email: user.email }, 'Password reset email failed to send');
    }

    return { message: 'If that email is registered, password reset instructions have been dispatched.' };
  }

  // Reset password
  async resetPassword(email: string, otp: string, newPass: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new NotFoundError('Invalid request');
    }

    const codeHash = this.hashString(otp);

    const otpRecord = await prisma.emailOtp.findFirst({
      where: {
        userId: user.id,
        purpose: OtpPurpose.RESET,
        usedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      throw new BadRequestError('No pending password reset request found.');
    }

    if (otpRecord.attempts >= 5) {
      throw new BadRequestError('Too many failed attempts. Please request a new reset code.');
    }

    if (new Date() > otpRecord.expiresAt) {
      throw new BadRequestError('Reset code has expired.');
    }

    if (otpRecord.codeHash !== codeHash) {
      await prisma.emailOtp.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestError('Invalid reset code');
    }

    const passwordHash = await bcrypt.hash(newPass, 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      prisma.emailOtp.update({
        where: { id: otpRecord.id },
        data: { usedAt: new Date() },
      }),
      // Revoke all existing sessions on password reset
      prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { message: 'Password has been successfully updated. You may now log in.' };
  }
}

export const authService = new AuthService();
