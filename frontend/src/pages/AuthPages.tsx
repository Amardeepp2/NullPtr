import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { api } from '../lib/api';
import {
  Lock,
  Mail,
  User as UserIcon,
  Building2,
  AlertCircle,
  CheckCircle2,
  Sun,
  Moon,
} from 'lucide-react';

interface AuthPageProps {
  mode: 'login' | 'register' | 'verify' | 'forgot' | 'reset';
}

export const AuthPages: React.FC<AuthPageProps> = ({ mode }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setAuth } = useAuthStore();
  const { isDark, toggleTheme } = useThemeStore();

  const [email, setEmail] = useState(searchParams.get('email') ?? '');

  useEffect(() => {
    const queryEmail = searchParams.get('email');
    if (queryEmail && (mode === 'verify' || mode === 'reset')) {
      setEmail(queryEmail);
    }
  }, [searchParams, mode]);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [institute, setInstitute] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const data = await api.fetchWithAuth<{ message?: string; emailSent?: boolean }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, username, password, institute }),
      });
      if (data.emailSent === false) {
        setMessage(null);
        setError(data.message || 'Account created, but we could not send the verification email. Please try Resend Code.');
      } else {
        setMessage('Account created! Please enter the 6-digit OTP sent to your email.');
      }
      navigate(`/verify?email=${encodeURIComponent(email)}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const data = await api.fetchWithAuth<{
        accessToken: string;
        user: any;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      setAuth(data.user, data.accessToken);
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid credentials';
      if (msg.includes('not verified')) {
        navigate(`/verify?email=${encodeURIComponent(email)}`);
      }
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await api.fetchWithAuth('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      });
      setMessage('Email verified! You can now sign in.');
      navigate('/login');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setError(null);
    setMessage(null);
    try {
      await api.fetchWithAuth('/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage('A new code has been dispatched.');
      setResendCooldown(60);
      const interval = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to resend code');
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await api.fetchWithAuth('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage('Reset instructions sent to your email.');
      navigate(`/reset?email=${encodeURIComponent(email)}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await api.fetchWithAuth('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, otp, newPassword }),
      });
      setMessage('Password reset successful! You can now log in.');
      navigate('/login');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reset password');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col font-sans"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Minimal Top Header */}
      <header
        className="h-14 border-b px-4 sm:px-6 flex items-center justify-between"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-main)' }}
      >
        <Link to="/" className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-md flex items-center justify-center font-mono font-bold text-sm"
            style={{
              backgroundColor: 'var(--brand)',
              color: isDark ? '#0b140d' : '#ffffff',
            }}
          >
            ∅*
          </div>
          <span className="font-bold text-[15px] tracking-tight">NullPointer</span>
        </Link>
        <button
          onClick={toggleTheme}
          className="p-2 rounded-md hover:opacity-80"
          style={{ color: 'var(--text-secondary)' }}
          aria-label="Toggle theme"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Form Card */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-[420px] np-surface rounded-lg p-6 sm:p-8 shadow-lg space-y-6">
          <div className="text-center space-y-1.5">
            <h2 className="text-xl font-bold tracking-tight">
              {mode === 'login' && 'Sign in to NullPointer'}
              {mode === 'register' && 'Create your account'}
              {mode === 'verify' && 'Verify your email'}
              {mode === 'forgot' && 'Reset your password'}
              {mode === 'reset' && 'Set a new password'}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {mode === 'login' && 'Continue your placement prep and track progress'}
              {mode === 'register' && 'Start solving problems and organizing your revision'}
              {mode === 'verify' && 'Enter the 6-digit verification code sent to your inbox'}
              {mode === 'forgot' && 'We will send a 6-digit reset code to your email'}
              {mode === 'reset' && 'Enter the code from your email and choose a new password'}
            </p>
          </div>

          {error && (
            <div
              className="flex items-start gap-2 p-3 rounded-md border text-xs"
              style={{
                backgroundColor: 'var(--hard-soft)',
                borderColor: 'var(--hard)',
                color: 'var(--hard)',
              }}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div
              className="flex items-start gap-2 p-3 rounded-md border text-xs"
              style={{
                backgroundColor: 'var(--easy-soft)',
                borderColor: 'var(--easy)',
                color: 'var(--easy)',
              }}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{message}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@institute.edu"
                    className="w-full pl-9 pr-3 py-2 rounded-md np-input text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Password</label>
                  <Link to="/forgot" className="text-xs hover:underline" style={{ color: 'var(--accent-blue)' }}>
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 rounded-md np-input text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-md text-sm np-btn-primary disabled:opacity-50"
              >
                {isSubmitting ? 'Signing in...' : 'Sign In'}
              </button>

              <p className="text-center text-xs pt-2" style={{ color: 'var(--text-secondary)' }}>
                New to NullPointer?{' '}
                <Link to="/register" className="font-semibold hover:underline" style={{ color: 'var(--brand-text)' }}>
                  Create an account
                </Link>
              </p>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Username</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="coder_zero"
                    className="w-full pl-9 pr-3 py-2 rounded-md np-input text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@institute.edu"
                    className="w-full pl-9 pr-3 py-2 rounded-md np-input text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars, 1 uppercase, 1 number"
                    className="w-full pl-9 pr-3 py-2 rounded-md np-input text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  College / Institute <span style={{ color: 'var(--text-muted)' }}>(optional)</span>
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    value={institute}
                    onChange={(e) => setInstitute(e.target.value)}
                    placeholder="NIT Trichy"
                    className="w-full pl-9 pr-3 py-2 rounded-md np-input text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-md text-sm np-btn-primary disabled:opacity-50"
              >
                {isSubmitting ? 'Creating account...' : 'Create Account'}
              </button>

              <p className="text-center text-xs pt-2" style={{ color: 'var(--text-secondary)' }}>
                Already have an account?{' '}
                <Link to="/login" className="font-semibold hover:underline" style={{ color: 'var(--brand-text)' }}>
                  Sign In
                </Link>
              </p>
            </form>
          )}

          {mode === 'verify' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Account Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@institute.edu"
                  className="w-full px-3 py-2 rounded-md np-input text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>6-Digit Verification Code</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full px-3 py-2.5 rounded-md np-input text-center text-xl tracking-[0.35em] font-mono font-bold"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-md text-sm np-btn-primary disabled:opacity-50"
              >
                {isSubmitting ? 'Verifying...' : 'Verify Email'}
              </button>

              <div className="flex justify-between items-center text-xs pt-2">
                <Link to="/login" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
                  ← Back to Sign In
                </Link>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0}
                  className="font-medium hover:underline disabled:opacity-50"
                  style={{ color: 'var(--accent-blue)' }}
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                </button>
              </div>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Registered Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@institute.edu"
                  className="w-full px-3 py-2 rounded-md np-input text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-md text-sm np-btn-primary disabled:opacity-50"
              >
                {isSubmitting ? 'Sending code...' : 'Send Reset Code'}
              </button>

              <p className="text-center text-xs pt-2">
                <Link to="/login" className="font-medium hover:underline" style={{ color: 'var(--accent-blue)' }}>
                  ← Back to Sign In
                </Link>
              </p>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Account Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@institute.edu"
                  className="w-full px-3 py-2 rounded-md np-input text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Reset Code</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full px-3 py-2 rounded-md np-input text-sm font-mono tracking-widest"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  className="w-full px-3 py-2 rounded-md np-input text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-md text-sm np-btn-primary disabled:opacity-50"
              >
                {isSubmitting ? 'Updating...' : 'Save New Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
