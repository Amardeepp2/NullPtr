import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
  AlertCircle,
  ExternalLink,
  QrCode,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user, updateUser, logout } = useAuthStore();

  // Profile Form
  const [username, setUsername] = useState(user?.username || '');
  const [institute, setInstitute] = useState(user?.institute || '');
  const [timezone, setTimezone] = useState(user?.timezone || 'Asia/Kolkata');

  // Reminders Form
  const [emailEnabled, setEmailEnabled] = useState(user?.reminderEmailEnabled ?? true);
  const [telegramEnabled, setTelegramEnabled] = useState(user?.reminderTelegramEnabled ?? false);
  const [reminderHour, setReminderHour] = useState(user?.reminderHour ?? 21);

  // Password Form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [telegramLinkInfo, setTelegramLinkInfo] = useState<{ deepLink: string; linkToken: string } | null>(null);

  // Update Profile Mutation
  const profileMutation = useMutation({
    mutationFn: () =>
      api.fetchWithAuth('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ username, institute, timezone }),
      }),
    onSuccess: (data: any) => {
      updateUser(data.user);
      setFeedback('Profile updated successfully.');
    },
  });

  // Update Reminders Mutation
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
      setFeedback('Reminder preferences saved.');
    },
  });

  // Generate Telegram Token Mutation
  const telegramTokenMutation = useMutation({
    mutationFn: () => api.fetchWithAuth<any>('/reminders/telegram/token', { method: 'POST' }),
    onSuccess: (data) => {
      setTelegramLinkInfo(data);
    },
  });

  // Change Password Mutation
  const passwordMutation = useMutation({
    mutationFn: () =>
      api.fetchWithAuth('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      }),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setFeedback('Password changed successfully.');
    },
    onError: (err: any) => {
      setFeedback(`Error: ${err.message}`);
    },
  });

  // Revoke all sessions mutation
  const logoutAllMutation = useMutation({
    mutationFn: () => api.fetchWithAuth('/auth/logout-all', { method: 'POST' }),
    onSuccess: async () => {
      await logout();
    },
  });

  return (
    <div className="max-w-3xl mx-auto space-y-8 font-mono">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <Settings className="w-6 h-6 text-cyan-400" />
          <span>Account Settings &amp; Reminders</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Manage your personal profile, local timezone, and daily streak break prevention reminders.
        </p>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* 1. Profile Section */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-slate-200">Personal Information</h3>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            profileMutation.mutate();
          }}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-slate-400">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-hidden"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-400">College / Institute</label>
              <input
                type="text"
                value={institute}
                onChange={(e) => setInstitute(e.target.value)}
                placeholder="NIT Trichy"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-slate-400">Local Timezone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-hidden"
            >
              <option value="Asia/Kolkata">Asia/Kolkata (IST, UTC+5:30)</option>
              <option value="UTC">UTC (Universal Coordinated Time)</option>
              <option value="America/New_York">America/New_York (EST/EDT)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
              <option value="Europe/London">Europe/London (GMT/BST)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={profileMutation.isPending}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile</span>
          </button>
        </form>
      </div>

      {/* 2. Daily Streak Reminders Section */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-400" />
          <span>Streak Preservation Reminders</span>
        </h3>
        <p className="text-xs text-slate-400">
          Receive proactive alerts if you haven't made an accepted solve today before your daily streak breaks at midnight.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            remindersMutation.mutate();
          }}
          className="space-y-4 text-xs"
        >
          {/* Email toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-cyan-400" />
              <div>
                <div className="font-bold text-slate-200">Email Notifications</div>
                <div className="text-[11px] text-slate-400">Receive warning email to {user?.email}</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={emailEnabled}
              onChange={(e) => setEmailEnabled(e.target.checked)}
              className="w-4 h-4 rounded text-cyan-500 bg-slate-900 border-slate-700"
            />
          </div>

          {/* Telegram toggle & Link button */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Send className="w-4 h-4 text-blue-400" />
                <div>
                  <div className="font-bold text-slate-200">Telegram Bot Notifications</div>
                  <div className="text-[11px] text-slate-400">Instant direct messages via your linked Telegram bot</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={telegramEnabled}
                onChange={(e) => setTelegramEnabled(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-500 bg-slate-900 border-slate-700"
              />
            </div>

            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Connect your personal Telegram account to activate bot commands.
              </span>
              <button
                type="button"
                onClick={() => telegramTokenMutation.mutate()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-slate-100 font-semibold transition-colors"
              >
                <span>Link Telegram</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            {telegramLinkInfo && (
              <div className="p-3 rounded-lg bg-slate-900 border border-blue-500/30 space-y-2 mt-2">
                <p className="text-[11px] text-slate-300">
                  Open the link below in Telegram or message <code className="text-cyan-400">/start {telegramLinkInfo.linkToken}</code> to the bot:
                </p>
                <a
                  href={telegramLinkInfo.deepLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs font-bold text-blue-400 hover:underline"
                >
                  &rarr; Click here to open Telegram Bot
                </a>
              </div>
            )}
          </div>

          {/* Reminder Hour */}
          <div className="space-y-1">
            <label className="text-slate-400">Preferred Daily Reminder Hour</label>
            <select
              value={reminderHour}
              onChange={(e) => setReminderHour(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-hidden"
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
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>Save Preferences</span>
          </button>
        </form>
      </div>

      {/* 3. Security Section */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
          <Lock className="w-4 h-4 text-rose-400" />
          <span>Security &amp; Password</span>
        </h3>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            passwordMutation.mutate();
          }}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-slate-400">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-hidden"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-400">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 chars, 1 uppercase, 1 number"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-hidden"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={passwordMutation.isPending || !currentPassword || !newPassword}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-slate-100 font-bold transition-all disabled:opacity-50"
          >
            <Lock className="w-4 h-4" />
            <span>Change Password</span>
          </button>
        </form>

        <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-4 text-xs">
          <div className="text-slate-400">
            Revoke all active refresh sessions across all browsers and devices.
          </div>
          <button
            type="button"
            disabled={logoutAllMutation.isPending}
            onClick={() => logoutAllMutation.mutate()}
            className="shrink-0 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-600/20 text-rose-400 border border-rose-500/30 font-semibold transition-colors disabled:opacity-50"
          >
            {logoutAllMutation.isPending ? 'Revoking...' : 'Log Out All Devices'}
          </button>
        </div>
      </div>
    </div>
  );
};

