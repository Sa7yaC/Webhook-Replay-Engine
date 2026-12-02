import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/authApi';
import PasswordInput from '../components/PasswordInput';
import hookpalLogo from '../assets/hookpal-logo.png';
import './Auth.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setNeedsVerification(false);
    setResendSuccess('');

    if (!email || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setErrorMessage(err.message || 'Invalid email or password.');
      if (err.data?.code === 'EMAIL_NOT_VERIFIED' || err.status === 403) {
        setNeedsVerification(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email.trim() || resending) return;
    setResending(true);
    setResendSuccess('');
    try {
      const res = await authApi.resendVerification(email.trim());
      setResendSuccess(res.message || 'Verification email sent. Please check your inbox.');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-split-card">
        {/* Left Dark + #4B0082 Visual Panel (Pin 3) */}
        <div className="auth-visual-panel">
          <div className="auth-visual-curtains" aria-hidden="true" />
          <div className="auth-visual-content">
            <h2 className="auth-visual-headline">
              Capture Every Event.<br />
              Replay With Confidence.
            </h2>
            <p className="auth-visual-sub">
              Focus on shipping your product while HookPal captures, inspects, and safely replays every incoming webhook.
            </p>
          </div>
        </div>

        {/* Right White Form Panel */}
        <div className="auth-form-panel">
          <Link to="/" className="auth-brand-row">
            <img src={hookpalLogo} alt="" className="auth-brand-logo" />
            <span className="auth-brand-name">HookPal</span>
          </Link>

          <h1 className="auth-title">Log in to your account</h1>
          <p className="auth-subtitle">Welcome back! Enter your details to access your projects.</p>

          {errorMessage && (
            <div className="auth-alert-error" role="alert">
              <div>{errorMessage}</div>
              {needsVerification && (
                <button
                  type="button"
                  className="auth-inline-action"
                  onClick={handleResendVerification}
                  disabled={resending}
                >
                  {resending ? 'Sending verification email...' : 'Resend verification email'}
                </button>
              )}
            </div>
          )}

          {resendSuccess && (
            <div className="auth-alert-success" role="status">
              {resendSuccess}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="auth-form-group">
              <label className="auth-label" htmlFor="email-input">
                Email
              </label>
              <input
                id="email-input"
                type="email"
                className="auth-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                autoComplete="email"
                required
              />
            </div>

            <div className="auth-form-group">
              <label className="auth-label" htmlFor="password-input">
                Password
              </label>
              <PasswordInput
                id="password-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                autoComplete="current-password"
                required
              />
            </div>

            <Link to="/forgot-password" className="auth-forgot-link">
              Forgot Password?
            </Link>

            <button
              type="submit"
              className="auth-button"
              disabled={submitting}
            >
              <span>{submitting ? 'Signing in...' : 'Log In'}</span>
              <span aria-hidden="true">→</span>
            </button>
          </form>

          <div className="auth-footer">
            Don&apos;t have an account?
            <Link to="/register">Create One</Link>
          </div>
        </div>
      </div>

      <div className="auth-page-copyright">
        &copy; {new Date().getFullYear()} HookPal. All rights reserved.
      </div>
    </div>
  );
}
