import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { useForgotPasswordMutation } from '../store/api/auth';
import { useToast } from '../components/ui/ToastContext';
import { isValidEmail } from '../utils/validators';
import { getErrorMessage } from '../utils/errorUtils';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useToast();
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    try {
      await forgotPassword({ email: email.trim() }).unwrap();
      setSent(true);
      showToast('Reset link sent if an account exists for this email.', 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not send reset email. Please try again.'));
    }
  };

  return (
    <AuthShell>
      {sent ? (
        <>
          <div className="auth-header">
            <span className="login-eyebrow">EMAIL SENT</span>
            <h2 className="auth-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={24} color="var(--color-success)" />
              Check your inbox.
            </h2>
            <p className="auth-subtitle">
              If an account exists for <strong>{email}</strong>, we&apos;ve sent a password reset link. Please check your inbox and spam folder.
            </p>
          </div>

          <div className="auth-form">
            <Link to="/login" className="btn-primary-gradient" style={{ textDecoration: 'none' }}>
              <ArrowLeft size={18} />
              <span>Back to Sign In</span>
            </Link>
            <button
              type="button"
              className="btn-social-outline"
              onClick={() => setSent(false)}
            >
              Try a different email
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="auth-header">
            <span className="login-eyebrow">ACCOUNT RECOVERY</span>
            <h2 className="auth-title">Reset your password.</h2>
            <p className="auth-subtitle">
              Enter your registered email address and we&apos;ll send you a secure link to set a new password.
            </p>
          </div>

          {error && (
            <div className="alert-banner-danger" role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="premium-input-group">
              <label className="premium-label" htmlFor="forgot-email">Email Address</label>
              <div className="premium-input-wrapper">
                <Mail size={18} className="premium-input-icon" />
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  required
                  className="premium-input"
                  placeholder="admin@yourhall.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value.toLowerCase())}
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
                  <span>Sending Reset Link...</span>
                </>
              ) : (
                <>
                  <span>Send Reset Link</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>

            <Link to="/login" className="btn-social-outline" style={{ textDecoration: 'none' }}>
              <ArrowLeft size={16} />
              <span>Back to Sign In</span>
            </Link>
          </form>
        </>
      )}
    </AuthShell>
  );
}
