import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

type ActiveProvider = 'brevo' | 'resend' | 'smtp' | 'none';

function parseFromAddress(raw: string): { name?: string; email: string } {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(?:"?([^"]*)"?\s*)?<([^>]+)>$/);
  if (match) {
    const name = match[1]?.trim();
    const email = match[2].trim();
    return name ? { name, email } : { email };
  }
  return { email: trimmed };
}

class EmailService {
  private provider: ActiveProvider = 'none';
  private transporter: Transporter | null = null;
  private fromAddress: string;

  constructor() {
    this.fromAddress = (env.EMAIL_FROM || env.SMTP_FROM).trim();
    this.provider = this.resolveProvider();

    if (this.provider === 'smtp' && env.SMTP_USER && env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
      if (env.NODE_ENV === 'production') {
        logger.warn(
          'Email provider is SMTP in production. Hosts like Render Free block outbound SMTP ports (25/465/587). Prefer BREVO_API_KEY or RESEND_API_KEY.'
        );
      }
    }

    if (this.provider === 'none') {
      if (env.NODE_ENV === 'production') {
        logger.error('No email provider configured in production. OTP and reminder emails will fail to send.');
      } else {
        logger.warn('No email provider configured. Emails will be logged to console in dev mode.');
      }
    } else {
      logger.info({ provider: this.provider, from: this.fromAddress }, 'Email provider initialized');
    }
  }

  private resolveProvider(): ActiveProvider {
    const pref = env.EMAIL_PROVIDER;
    const hasBrevo = Boolean(env.BREVO_API_KEY);
    const hasResend = Boolean(env.RESEND_API_KEY);
    const hasSmtp = Boolean(env.SMTP_USER && env.SMTP_PASS);

    if (pref === 'brevo') return hasBrevo ? 'brevo' : 'none';
    if (pref === 'resend') return hasResend ? 'resend' : 'none';
    if (pref === 'smtp') return hasSmtp ? 'smtp' : 'none';

    // auto: prefer HTTPS APIs over SMTP
    if (hasBrevo) return 'brevo';
    if (hasResend) return 'resend';
    if (hasSmtp) return 'smtp';
    return 'none';
  }

  private async sendViaBrevo(to: string, subject: string, text: string, html: string): Promise<boolean> {
    const sender = parseFromAddress(this.fromAddress);
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.BREVO_API_KEY!.trim(),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: to }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      logger.error({ provider: 'brevo', status: res.status, body, to, subject }, 'Failed to send email via Brevo');
      return false;
    }

    logger.info({ provider: 'brevo', to, subject }, 'Email sent successfully');
    return true;
  }

  private async sendViaResend(to: string, subject: string, text: string, html: string): Promise<boolean> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY!.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.fromAddress,
        to: [to],
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      logger.error({ provider: 'resend', status: res.status, body, to, subject }, 'Failed to send email via Resend');
      return false;
    }

    logger.info({ provider: 'resend', to, subject }, 'Email sent successfully');
    return true;
  }

  async sendMail(to: string, subject: string, text: string, html: string): Promise<boolean> {
    if (this.provider === 'none') {
      if (env.NODE_ENV === 'production') {
        logger.error({ to, subject }, 'Email skipped: no email provider configured in production');
        return false;
      }
      logger.info({ to, subject, text }, '📧 [DEV EMAIL SIMULATION]');
      return true;
    }

    try {
      if (this.provider === 'brevo') {
        return await this.sendViaBrevo(to, subject, text, html);
      }
      if (this.provider === 'resend') {
        return await this.sendViaResend(to, subject, text, html);
      }
      if (this.provider === 'smtp' && this.transporter) {
        await this.transporter.sendMail({
          from: this.fromAddress,
          to,
          subject,
          text,
          html,
        });
        logger.info({ provider: 'smtp', to, subject }, 'Email sent successfully');
        return true;
      }
      return false;
    } catch (err) {
      logger.error({ err, provider: this.provider, to, subject }, 'Failed to send email');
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

