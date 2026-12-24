import { Request, Response, NextFunction } from 'express';
import { authService } from './service.js';
import {
  registerSchema,
  verifyOtpSchema,
  resendOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  changePasswordSchema,
} from './schema.js';
import { prisma } from '../../config/database.js';
import { BadRequestError, NotFoundError, UnauthorizedError } from '../../utils/errors.js';
import bcrypt from 'bcrypt';

const isProd = process.env.NODE_ENV === 'production';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd,
  sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const CLEAR_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd,
  sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
};

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = registerSchema.parse(req.body);
      const result = await authService.register(validated);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }

  async verifyOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, otp } = verifyOtpSchema.parse(req.body);
      const result = await authService.verifyOtp(email, otp);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async resendOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = resendOtpSchema.parse(req.body);
      const result = await authService.resendOtp(email);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const result = await authService.login({
        email,
        password,
        userAgent: req.headers['user-agent'],
        ip: req.ip,
      });

      res.cookie('refreshToken', result.refreshToken, COOKIE_OPTIONS);

      res.json({
        message: 'Login successful',
        accessToken: result.accessToken,
        user: result.user,
      });
    } catch (err) {
      next(err);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
      if (!refreshToken) {
        throw new UnauthorizedError('Refresh token required');
      }

      const result = await authService.refreshTokens(
        refreshToken,
        req.headers['user-agent'],
        req.ip
      );

      res.cookie('refreshToken', result.refreshToken, COOKIE_OPTIONS);

      res.json({
        accessToken: result.accessToken,
      });
    } catch (err) {
      res.clearCookie('refreshToken', CLEAR_COOKIE_OPTIONS);
      next(err);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
      await authService.logout(refreshToken);
      res.clearCookie('refreshToken', CLEAR_COOKIE_OPTIONS);
      res.json({ message: 'Logged out successfully' });
    } catch (err) {
      next(err);
    }
  }

  async logoutAll(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      await authService.logoutAll(req.user.id);
      res.clearCookie('refreshToken', CLEAR_COOKIE_OPTIONS);
      res.json({ message: 'All active sessions have been revoked' });
    } catch (err) {
      next(err);
    }
  }

  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = forgotPasswordSchema.parse(req.body);
      const result = await authService.forgotPassword(email);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, otp, newPassword } = resetPasswordSchema.parse(req.body);
      const result = await authService.resetPassword(email, otp, newPassword);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          institute: true,
          avatarUrl: true,
          timezone: true,
          isVerified: true,
          reminderEmailEnabled: true,
          reminderTelegramEnabled: true,
          reminderHour: true,
          createdAt: true,
        },
      });

      if (!user) throw new NotFoundError('User not found');
      res.json(user);
    } catch (err) {
      next(err);
    }
  }

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const validated = updateProfileSchema.parse(req.body);

      if (validated.username && validated.username !== req.user.username) {
        const existing = await prisma.user.findUnique({
          where: { username: validated.username },
        });
        if (existing) {
          throw new BadRequestError('Username is already taken');
        }
      }

      const updated = await prisma.user.update({
        where: { id: req.user.id },
        data: validated,
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          institute: true,
          avatarUrl: true,
          timezone: true,
          updatedAt: true,
        },
      });

      res.json({
        message: 'Profile updated successfully',
        user: updated,
      });
    } catch (err) {
      next(err);
    }
  }

  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
      });

      if (!user) throw new NotFoundError();

      const match = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!match) {
        throw new BadRequestError('Incorrect current password');
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      });

      res.json({ message: 'Password changed successfully' });
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();

