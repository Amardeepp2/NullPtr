import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { api } from '../lib/api';
import {
  Settings,
  Bell,
  Mail,
  Send,
  Lock,
  Save,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user, updateUser, logout } = useAuthStore();

  const [username, setUsername] = useState(user?.username || '');
  const [institute, setInstitute] = useState(user?.institute || '');
  const [timezone, setTimezone] = useState(user?.timezone || 'Asia/Kolkata');

  const [emailEnabled, setEmailEnabled] = useState(user?.reminderEmailEnabled ?? true);
  const [telegramEnabled, setTelegramEnabled] = useState(user?.reminderTelegramEnabled ?? false);
  const [reminderHour, setReminderHour] = useState(user?.reminderHour ?? 21);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [telegramLinkInfo, setTelegramLinkInfo] = useState<{ deepLink: string; linkToken: string } | null>(null);

  const profileMutation = useMutation({
    mutationFn: () =>
      api.fetchWithAuth('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ username, institute, timezone }),
      }),
    onSuccess: (data: any) => {
      updateUser(data.user);
      setIsError(false);
      setFeedback('Profile updated successfully.');
    },
    onError: (err: any) => {
      setIsError(true);
      setFeedback(err.message || 'Failed to update profile.');
    },
  });

  const remindersMutation = useMutation({
    mutationFn: () =>
      api.fetchWithAuth('/reminders/preferences', {
        method: 'PATCH',
        body: JSON.stringify({
          reminderEmailEnabled: emailEnabled,
          reminderTelegramEnabled: telegramEnabled,
          reminderHour: Number(reminderHour),
          timezone,
        }),
      }),
    onSuccess: (data: any) => {
      updateUser(data);
      setIsError(false);
      setFeedback('Reminder preferences saved.');
    },
  });

  const telegramTokenMutation = useMutation({
    mutationFn: () => api.fetchWithAuth<any>('/reminders/telegram/token', { method: 'POST' }),
    onSuccess: (data) => {
      setTelegramLinkInfo(data);
    },
  });

  const passwordMutation = useMutation({
    mutationFn: () =>
      api.fetchWithAuth('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      }),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setIsError(false);
      setFeedback('Password changed successfully.');
    },
    onError: (err: any) => {
      setIsError(true);
      setFeedback(err.message || 'Failed to change password.');
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: () => api.fetchWithAuth('/auth/logout-all', { method: 'POST' }),
    onSuccess: async () => {
      await logout();
    },
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
          <Settings className="w-5 h-5" style={{ color: 'var(--brand-text)' }} />
          <span>Settings &amp; Reminders</span>
        </h1>
        <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          Manage your profile, timezone, daily streak notifications, and account security.
        </p>
      </div>

      {feedback && (
        <div
          className="p-3.5 rounded-md border text-xs flex items-center gap-2"
          style={{
            backgroundColor: isError ? 'var(--hard-soft)' : 'var(--easy-soft)',
            borderColor: isError ? 'var(--hard)' : 'var(--easy)',
            color: isError ? 'var(--hard)' : 'var(--easy)',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Profile */}
      <div className="np-surface rounded-lg p-6 space-y-4">
        <h2 className="text-sm font-bold">Profile</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            profileMutation.mutate();
          }}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 rounded-md np-input text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>College / Institute</label>
              <input
                type="text"
                value={institute}
                onChange={(e) => setInstitute(e.target.value)}
                placeholder="NIT Trichy"
                className="w-full px-3 py-2 rounded-md np-input text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>Timezone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 rounded-md np-input text-sm"
            >
              <option value="Asia/Kolkata">Asia/Kolkata (IST, UTC+5:30)</option>
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York (EST/EDT)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
              <option value="Europe/London">Europe/London (GMT/BST)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={profileMutation.isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md np-btn-primary disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Profile</span>
          </button>
        </form>
      </div>

      {/* Reminders */}
      <div className="np-surface rounded-lg p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Bell className="w-4 h-4" style={{ color: 'var(--accent-amber)' }} />
            <span>Streak Reminders</span>
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Get notified before midnight if you haven't logged an accepted submission today.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            remindersMutation.mutate();
          }}
          className="space-y-3.5 text-xs"
        >
          <div
            className="flex items-center justify-between p-3.5 rounded-md border"
            style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-main)' }}
          >
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4" style={{ color: 'var(--brand-text)' }} />
              <div>
                <div className="font-semibold">Email Reminders</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{user?.email}</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={emailEnabled}
              onChange={(e) => setEmailEnabled(e.target.checked)}
              className="w-4 h-4"
            />
          </div>

          <div
            className="p-3.5 rounded-md border space-y-3"
            style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-main)' }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Send className="w-4 h-4" style={{ color: 'var(--accent-blue)' }} />
                <div>
                  <div className="font-semibold">Telegram Bot Reminders</div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Direct alerts via Telegram</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={telegramEnabled}
                onChange={(e) => setTelegramEnabled(e.target.checked)}
                className="w-4 h-4"
              />
            </div>

            <div className="pt-2.5 border-t flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--border-main)' }}>
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Link your Telegram account to enable bot alerts.
              </span>
              <button
                type="button"
                onClick={() => telegramTokenMutation.mutate()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold"
                style={{ backgroundColor: 'var(--accent-blue-soft)', color: 'var(--accent-blue)' }}
              >
                <span>Link Telegram</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            {telegramLinkInfo && (
              <div
                className="p-3 rounded-md border text-[11px] space-y-1.5"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--accent-blue)' }}
              >
                <p style={{ color: 'var(--text-secondary)' }}>
                  Open the bot link or send <code className="font-mono font-semibold">/start {telegramLinkInfo.linkToken}</code>:
                </p>
                <a
                  href={telegramLinkInfo.deepLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-semibold hover:underline"
                  style={{ color: 'var(--accent-blue)' }}
                >
                  Open Telegram Bot →
                </a>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>Preferred Reminder Hour</label>
            <select
              value={reminderHour}
              onChange={(e) => setReminderHour(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-md np-input text-sm"
            >
              {Array.from({ length: 24 }).map((_, h) => (
                <option key={h} value={h}>
                  {h.toString().padStart(2, '0')}:00 ({h >= 12 ? `${h === 12 ? 12 : h - 12} PM` : `${h === 0 ? 12 : h} AM`})
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={remindersMutation.isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md np-btn-primary disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Preferences</span>
          </button>
        </form>
      </div>

      {/* Security */}
      <div className="np-surface rounded-lg p-6 space-y-4">
        <h2 className="text-sm font-bold flex items-center gap-2">
          <Lock className="w-4 h-4" style={{ color: 'var(--hard)' }} />
          <span>Security</span>
        </h2>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            passwordMutation.mutate();
          }}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-md np-input text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                className="w-full px-3 py-2 rounded-md np-input text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={passwordMutation.isPending || !currentPassword || !newPassword}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md font-semibold text-white disabled:opacity-50"
            style={{ backgroundColor: 'var(--hard)' }}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Change Password</span>
          </button>
        </form>

        <div
          className="pt-4 border-t flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{ borderColor: 'var(--border-main)' }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>
            Revoke all active sessions across all browsers and devices.
          </span>
          <button
            type="button"
            disabled={logoutAllMutation.isPending}
            onClick={() => logoutAllMutation.mutate()}
            className="px-3.5 py-2 rounded-md font-semibold border transition-opacity hover:opacity-85 disabled:opacity-50"
            style={{
              backgroundColor: 'var(--hard-soft)',
              borderColor: 'var(--hard)',
              color: 'var(--hard)',
            }}
          >
            {logoutAllMutation.isPending ? 'Revoking...' : 'Log Out All Devices'}
          </button>
        </div>
      </div>
    </div>
  );
};
