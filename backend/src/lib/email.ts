import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

class EmailService {
  private transporter: Transporter | null = null;

  constructor() {
    if (env.SMTP_USER && env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
    } else {
      logger.warn('SMTP credentials not provided. Emails will be logged to console in dev mode.');
    }
  }

  async sendMail(to: string, subject: string, text: string, html: string): Promise<boolean> {
    if (!this.transporter) {
      logger.info({ to, subject, text }, '📧 [DEV EMAIL SIMULATION]');
      return true;
    }

    try {
      await this.transporter.sendMail({
        from: env.SMTP_FROM,
        to,
        subject,
        text,
        html,
      });
      logger.info({ to, subject }, 'Email sent successfully');
      return true;
    } catch (err) {
      logger.error({ err, to, subject }, 'Failed to send email');
      return false;
    }
  }

  async sendOtpEmail(to: string, username: string, otpCode: string, purpose: 'VERIFY' | 'RESET') {
    const action = purpose === 'VERIFY' ? 'Email Verification' : 'Password Reset';
    const subject = `[Null Pointer] Your OTP for ${action}: ${otpCode}`;

    const text = `Hello ${username},\n\nYour one-time verification code is: ${otpCode}\n\nThis code is valid for 10 minutes. If you did not request this, please ignore this email.\n\n— The Null Pointer Team`;

    const html = `
    <div style="font-family: 'JetBrains Mono', Consolas, monospace; background: #0b0f19; color: #e2e8f0; padding: 32px; border-radius: 8px; max-width: 500px; margin: auto;">
      <h2 style="color: #38bdf8; margin-top: 0;">&gt; Null Pointer (∅*)</h2>
      <p style="font-size: 15px; color: #94a3b8;">Authentication Request: <strong>${action}</strong></p>
      <p>Hello <strong style="color: #f1f5f9;">${username}</strong>,</p>
      <p>Your one-time security code is:</p>
      <div style="background: #1e293b; padding: 16px; border-radius: 6px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #38bdf8; margin: 20px 0;">
        ${otpCode}
      </div>
      <p style="font-size: 13px; color: #64748b;">Code expires in 10 minutes. Max 5 verification attempts permitted.</p>
      <hr style="border: 0; border-top: 1px solid #334155; margin: 24px 0;" />
      <p style="font-size: 11px; color: #475569;">© 2026 Null Pointer Placement & Practice Platform</p>
    </div>
    `;

    return this.sendMail(to, subject, text, html);
  }

  async sendStreakReminderEmail(to: string, username: string, currentStreak: number) {
    const subject = `⚠️ [Null Pointer] Don't break your ${currentStreak}-day streak!`;

    const text = `Hey ${username},\n\nOur system detected 0 submissions from you today so far. Solve at least one problem or review your due revisions before midnight to maintain your ${currentStreak}-day streak!\n\nOpen Null Pointer: ${env.APP_URL}/practice\n\n— Null Pointer Bot`;

    const html = `
    <div style="font-family: 'JetBrains Mono', Consolas, monospace; background: #0b0f19; color: #e2e8f0; padding: 32px; border-radius: 8px; max-width: 500px; margin: auto;">
      <h2 style="color: #f59e0b; margin-top: 0;">&gt; Daily Streak Alert</h2>
      <p>Hey <strong style="color: #f1f5f9;">${username}</strong>,</p>
      <p>You currently hold an active streak of <span style="color: #10b981; font-weight: bold;">${currentStreak} days</span>.</p>
      <p>We haven't detected an accepted submission from your account today. Don't let your progress slip away!</p>
      <div style="margin: 24px 0; text-align: center;">
        <a href="${env.APP_URL}/practice" style="background: #38bdf8; color: #020617; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">
          Solve a Problem Now →
        </a>
      </div>
      <p style="font-size: 12px; color: #64748b;">You can adjust notification preferences in your Account Settings.</p>
    </div>
    `;

    return this.sendMail(to, subject, text, html);
  }
}

export const emailService = new EmailService();

