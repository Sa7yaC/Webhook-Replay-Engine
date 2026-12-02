import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../services/authApi';
import PasswordInput from '../components/PasswordInput';
import hookpalLogo from '../assets/hookpal-logo.png';
import './Auth.css';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!token) {
      setErrorMessage('Reset token is missing or invalid. Please request a new password reset link.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword({ token, password });
      setSuccessMessage('Password has been reset successfully! Redirecting to login...');
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 2000);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to reset password. The link may have expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-split-card">
        <div className="auth-visual-panel">
          <div className="auth-visual-curtains" aria-hidden="true" />
          <div className="auth-visual-content">
            <h2 className="auth-visual-headline">
              Set Your New<br />
              Credentials.
            </h2>
            <p className="auth-visual-sub">
              Choose a strong password to protect your HookPal projects and API keys.
            </p>
          </div>
        </div>

        <div className="auth-form-panel">
          <Link to="/" className="auth-brand-row">
            <img src={hookpalLogo} alt="" className="auth-brand-logo" />
            <span className="auth-brand-name">HookPal</span>
          </Link>

          <h1 className="auth-title">Create a new password</h1>
          <p className="auth-subtitle">
            Ensure your account stays secure by choosing a strong password.
          </p>

          {errorMessage && (
            <div className="auth-alert-error" role="alert">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="auth-alert-success" role="status">
              {successMessage}
            </div>
          )}

          {!token ? (
            <div>
              <div className="auth-alert-error">
                No reset token found in URL. Please use the reset link sent to your email.
              </div>
              <div className="auth-footer" style={{ borderTop: 'none', paddingTop: 0 }}>
                <Link to="/forgot-password" style={{ color: '#4B0082', fontWeight: 600 }}>
                  Request New Reset Link
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              <div className="auth-form-group">
                <label className="auth-label" htmlFor="reset-new-password">
                  New Password
                </label>
                <PasswordInput
                  id="reset-new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting || !!successMessage}
                  autoComplete="new-password"
                  required
                />
                <span className="auth-password-help">Minimum 8 characters.</span>
              </div>

              <div className="auth-form-group">
                <label className="auth-label" htmlFor="reset-confirm-password">
                  Confirm Password
                </label>
                <PasswordInput
                  id="reset-confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={submitting || !!successMessage}
                  autoComplete="new-password"
                  required
                />
              </div>

              <button
                type="submit"
                className="auth-button"
                disabled={submitting || !!successMessage}
              >
                <span>{submitting ? 'Resetting password...' : 'Reset password'}</span>
                <span aria-hidden="true">→</span>
              </button>
            </form>
          )}

          <div className="auth-footer">
            Remembered your password?
            <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>

      <div className="auth-page-copyright">
        &copy; {new Date().getFullYear()} HookPal. All rights reserved.
      </div>
    </div>
  );
}
