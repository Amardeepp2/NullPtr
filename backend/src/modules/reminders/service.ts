import crypto from 'crypto';
import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { emailService } from '../../lib/email.js';
import { logger } from '../../lib/logger.js';
import { dashboardService } from '../dashboard/service.js';
import { ReminderChannel } from '@prisma/client';

export class RemindersService {
  /**
   * Generate one-time linking token for Telegram bot: /start <token>
   */
  async generateTelegramLinkToken(userId: string) {
    const rawToken = `np_${crypto.randomBytes(16).toString('hex')}`;

    await prisma.telegramLink.upsert({
      where: { userId },
      update: {
        linkToken: rawToken,
      },
      create: {
        userId,
        chatId: '', // Populated upon webhook /start invocation
        linkToken: rawToken,
      },
    });

    const botUsername = env.TELEGRAM_BOT_USERNAME || (env.TELEGRAM_BOT_TOKEN ? 'NullPointerBot' : 'MockBot');
    const deepLink = `https://t.me/${botUsername}?start=${rawToken}`;

    return {
      linkToken: rawToken,
      deepLink,
    };
  }

  async updatePreferences(
    userId: string,
    data: {
      reminderEmailEnabled?: boolean;
      reminderTelegramEnabled?: boolean;
      reminderHour?: number;
      timezone?: string;
    }
  ) {
    return prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        reminderEmailEnabled: true,
        reminderTelegramEnabled: true,
        reminderHour: true,
        timezone: true,
      },
    });
  }

  /**
   * Send a direct message to a Telegram chat via Bot API fetch
   */
  async sendTelegramMessage(chatId: string, text: string): Promise<boolean> {
    if (!env.TELEGRAM_BOT_TOKEN) {
      logger.info({ chatId, text }, '🤖 [DEV TELEGRAM SIMULATION]');
      return true;
    }

    try {
      const url = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'Markdown',
        }),
      });
      return res.ok;
    } catch (err) {
      logger.error({ err, chatId }, 'Failed to dispatch Telegram message');
      return false;
    }
  }

  /**
   * Process Telegram incoming Webhook
   */
  async handleTelegramWebhook(update: {
    message?: {
      chat: { id: number };
      text?: string;
      from?: { first_name: string };
    };
  }) {
    if (!update.message || !update.message.text) return { ok: true };

    const chatId = String(update.message.chat.id);
    const text = update.message.text.trim();

    // 1. /start <token>
    if (text.startsWith('/start')) {
      const parts = text.split(' ');
      if (parts.length > 1) {
        const token = parts[1].trim();
        const linkRecord = await prisma.telegramLink.findFirst({
          where: { linkToken: token },
          include: { user: true },
        });

        if (linkRecord) {
          await prisma.telegramLink.update({
            where: { id: linkRecord.id },
            data: {
              chatId,
              linkedAt: new Date(),
            },
          });

          await prisma.user.update({
            where: { id: linkRecord.userId },
            data: { reminderTelegramEnabled: true },
          });

          await this.sendTelegramMessage(
            chatId,
            `👋 *Null Pointer (∅\\*) Connected!*\n\nWelcome, *${linkRecord.user.username}*! Your Telegram account has been linked successfully. You will receive daily streak reminders before midnight if no solves are detected.\n\nAvailable commands:\n/stats - View your current stats\n/due - Check due spaced revisions\n/mute - Toggle notifications`
          );
          return { ok: true };
        }
      }

      await this.sendTelegramMessage(
        chatId,
        '⚠️ Invalid or expired connection token. Please click "Link Telegram" in your Null Pointer account settings.'
      );
      return { ok: true };
    }

    // Lookup user by chatId
    const link = await prisma.telegramLink.findFirst({
      where: { chatId },
      include: { user: true },
    });

    if (!link) {
      await this.sendTelegramMessage(
        chatId,
        'Please link your Null Pointer account first from the Settings dashboard.'
      );
      return { ok: true };
    }

    // 2. /stats
    if (text === '/stats') {
      const solvesCount = await prisma.userProblemProgress.count({
        where: { userId: link.userId, status: 'SOLVED' },
      });
      await this.sendTelegramMessage(
        chatId,
        `📊 *Your Null Pointer Stats*\n\n👤 User: *${link.user.username}*\n✅ In-App Solves: *${solvesCount}*\n🔗 Web App: ${env.APP_URL}/dashboard`
      );
      return { ok: true };
    }

    // 3. /due
    if (text === '/due') {
      const dueCount = await prisma.revision.count({
        where: { userId: link.userId, nextDue: { lte: new Date() } },
      });
      await this.sendTelegramMessage(
        chatId,
        `📚 *Revisions Due*: *${dueCount}* topic(s)/problem(s) waiting for review today.\n\nReview now: ${env.APP_URL}/revision`
      );
      return { ok: true };
    }

    // 4. /mute
    if (text === '/mute') {
      const updated = await prisma.user.update({
        where: { id: link.userId },
        data: { reminderTelegramEnabled: !link.user.reminderTelegramEnabled },
      });
      const statusText = updated.reminderTelegramEnabled ? 'Enabled ✅' : 'Muted 🔕';
      await this.sendTelegramMessage(chatId, `Telegram alerts are now: *${statusText}*`);
      return { ok: true };
    }

    return { ok: true };
  }

  /**
   * Hourly Streak Reminder Check Engine (called by BullMQ scheduler job)
   */
  async runHourlyReminderCheck() {
    logger.info('⏰ Running hourly streak reminder evaluation...');

    // Find all users with at least one reminder channel enabled
    const candidates = await prisma.user.findMany({
      where: {
        isBanned: false,
        isVerified: true,
        OR: [{ reminderEmailEnabled: true }, { reminderTelegramEnabled: true }],
      },
      include: {
        telegramLink: true,
      },
    });

    const now = new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let sentEmails = 0;
    let sentTelegrams = 0;

    for (const user of candidates) {
      try {
        // Evaluate user's current local hour
        const userTimeStr = new Intl.DateTimeFormat('en-US', {
          timeZone: user.timezone || 'Asia/Kolkata',
          hour: 'numeric',
          hour12: false,
        }).format(now);

        const userCurrentHour = parseInt(userTimeStr, 10);

        // Check if current hour has passed or matches reminderHour
        if (userCurrentHour < user.reminderHour) {
          continue; // Not yet time for this user
        }

        // Check if user solved any problem today (in-app OR platform solves)
        const [inAppToday, platformToday] = await Promise.all([
          prisma.userProblemProgress.count({
            where: {
              userId: user.id,
              status: 'SOLVED',
              firstSolvedAt: { gte: today },
            },
          }),
          prisma.platformSolve.count({
            where: {
              userId: user.id,
              solvedAt: { gte: today },
            },
          }),
        ]);

        if (inAppToday > 0 || platformToday > 0) {
          continue; // User already active today!
        }

        // Email Channel
        if (user.reminderEmailEnabled) {
          const alreadyLogged = await prisma.reminderLog.findUnique({
            where: {
              userId_channel_date: {
                userId: user.id,
                channel: ReminderChannel.EMAIL,
                date: today,
              },
            },
          });

          if (!alreadyLogged) {
            const summary = await dashboardService.getSummary(user.id);
            await emailService.sendStreakReminderEmail(
              user.email,
              user.username,
              summary.streak.current
            );
            await prisma.reminderLog.create({
              data: {
                userId: user.id,
                channel: ReminderChannel.EMAIL,
                date: today,
              },
            });
            sentEmails++;
          }
        }

        // Telegram Channel
        if (user.reminderTelegramEnabled && user.telegramLink?.chatId) {
          const alreadyLogged = await prisma.reminderLog.findUnique({
            where: {
              userId_channel_date: {
                userId: user.id,
                channel: ReminderChannel.TELEGRAM,
                date: today,
              },
            },
          });

          if (!alreadyLogged) {
            await this.sendTelegramMessage(
              user.telegramLink.chatId,
              `⚠️ *Don't break your streak, ${user.username}!*\n\nZero accepted solves detected today. Solve at least one problem before midnight:\n${env.APP_URL}/practice`
            );
            await prisma.reminderLog.create({
              data: {
                userId: user.id,
                channel: ReminderChannel.TELEGRAM,
                date: today,
              },
            });
            sentTelegrams++;
          }
        }
      } catch (userErr) {
        logger.error({ userErr, userId: user.id }, 'Error evaluating reminder for user');
      }
    }

    logger.info({ sentEmails, sentTelegrams }, 'Hourly reminder evaluation finished');
    return { sentEmails, sentTelegrams };
  }
}

export const remindersService = new RemindersService();

