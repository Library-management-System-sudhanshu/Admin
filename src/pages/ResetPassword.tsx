import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, ArrowLeft, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { useResetPasswordMutation } from '../store/api/auth';
import { useToast } from '../components/ui/ToastContext';
import { getErrorMessage } from '../utils/errorUtils';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isDone, setIsDone] = useState(false);

  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Invalid or missing reset token.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      const res = await resetPassword({ token, newPassword }).unwrap();
      setIsDone(true);
      showToast(res.message || 'Password reset successfully!', 'success');
      setTimeout(() => navigate('/login', { replace: true }), 2000);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to reset password. The link may have expired.'));
    }
  };

  return (
    <AuthShell>
      {isDone ? (
        <>
          <div className="auth-header">
            <span className="login-eyebrow">PASSWORD UPDATED</span>
            <h2 className="auth-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={24} color="var(--color-success)" />
              All set.
            </h2>
            <p className="auth-subtitle">
              Your password has been updated. Redirecting you to sign in...
            </p>
          </div>
          <div className="auth-form">
            <Link to="/login" className="btn-primary-gradient" style={{ textDecoration: 'none' }}>
              <span>Go to Sign In</span>
              <ArrowRight size={18} />
            </Link>
          </div>
        </>
      ) : (
        <>
          <div className="auth-header">
            <span className="login-eyebrow">CHOOSE NEW PASSWORD</span>
            <h2 className="auth-title">Set a new password.</h2>
            <p className="auth-subtitle">
              Create a strong password with at least 6 characters for your Trishul workspace.
            </p>
          </div>

          {(!token || error) && (
            <div className="alert-banner-danger" role="alert">
              <AlertCircle size={16} />
              <span>
                {!token
                  ? 'Reset token is missing or invalid. Please request a new password reset link.'
                  : error}
              </span>
            </div>
          )}

          {!token ? (
            <div className="auth-form">
              <Link to="/forgot-password" className="btn-primary-gradient" style={{ textDecoration: 'none' }}>
                <span>Request New Link</span>
                <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn-social-outline" style={{ textDecoration: 'none' }}>
                <ArrowLeft size={16} />
                <span>Back to Sign In</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form">
              <div className="premium-input-group">
                <label className="premium-label" htmlFor="reset-password">New Password</label>
                <div className="premium-input-wrapper">
                  <Lock size={18} className="premium-input-icon" />
                  <input
                    id="reset-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    className="premium-input has-toggle"
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="input-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="premium-input-group">
                <label className="premium-label" htmlFor="reset-confirm">Confirm Password</label>
                <div className="premium-input-wrapper">
                  <Lock size={18} className="premium-input-icon" />
                  <input
                    id="reset-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    className="premium-input"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary-gradient"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <svg className="premium-spinner" viewBox="0 0 50 50">
                      <circle className="premium-spinner-circle" cx="25" cy="25" r="20" fill="none" strokeWidth="5" stroke="currentColor"></circle>
                    </svg>
                    <span>Resetting Password...</span>
                  </>
                ) : (
                  <>
                    <span>Reset Password</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

              <Link to="/login" className="btn-social-outline" style={{ textDecoration: 'none' }}>
                <ArrowLeft size={16} />
                <span>Back to Sign In</span>
              </Link>
            </form>
          )}
        </>
      )}
    </AuthShell>
  );
}
