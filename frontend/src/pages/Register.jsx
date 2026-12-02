import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/authApi';
import PasswordInput from '../components/PasswordInput';
import hookpalLogo from '../assets/hookpal-logo.png';
import './Auth.css';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [verificationSentTo, setVerificationSentTo] = useState('');
  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState('');

  const { register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!name.trim()) {
      setErrorMessage('Please provide your name.');
      return;
    }

    if (!email.trim()) {
      setErrorMessage('Please provide your email.');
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
      const normalized = email.trim();
      await register(name.trim(), normalized, password);
      setVerificationSentTo(normalized);
      setResendStatus('');
    } catch (err) {
      setErrorMessage(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!verificationSentTo || resending) return;
    setErrorMessage('');
    setResendStatus('');
    setResending(true);
    try {
      const res = await authApi.resendVerification(verificationSentTo);
      setResendStatus(res.message || 'Verification email resent. Please check your inbox.');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-split-card">
        {/* Left Dark + #4B0082 Visual Panel */}
        <div className="auth-visual-panel">
          <div className="auth-visual-curtains" aria-hidden="true" />
          <div className="auth-visual-content">
            <h2 className="auth-visual-headline">
              Zero-Loss Webhooks.<br />
              One SDK Away.
            </h2>
            <p className="auth-visual-sub">
              Create your project, generate a cryptographic API key, and inspect live events in minutes.
            </p>
          </div>
        </div>

        {/* Right White Form Panel */}
        <div className="auth-form-panel">
          <Link to="/" className="auth-brand-row">
            <img src={hookpalLogo} alt="" className="auth-brand-logo" />
            <span className="auth-brand-name">HookPal</span>
          </Link>

          <h1 className="auth-title">
            {verificationSentTo ? 'Verify your email' : 'Create your account'}
          </h1>
          <p className="auth-subtitle">
            {verificationSentTo
              ? 'One quick step before your workspace opens.'
              : 'Start capturing and replaying webhooks in seconds.'}
          </p>

          {errorMessage && (
            <div className="auth-alert-error" role="alert">
              {errorMessage}
            </div>
          )}

          {resendStatus && (
            <div className="auth-alert-success" role="status">
              {resendStatus}
            </div>
          )}

          {verificationSentTo ? (
            <div>
              <div className="auth-verify-box">
                <p style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#3f3f46', lineHeight: 1.55 }}>
                  We sent a verification link to{' '}
                  <span className="auth-verify-email">{verificationSentTo}</span>.
                  Open the link in your inbox to activate your account.
                </p>
                <p style={{ margin: 0, fontSize: '12.5px', color: '#71717a' }}>
                  Didn&apos;t see it? Check your spam folder or resend below.
                </p>
              </div>

              <button
                type="button"
                className="auth-button"
                onClick={handleResend}
                disabled={resending}
              >
                <span>{resending ? 'Sending verification email...' : 'Resend Verification Email'}</span>
              </button>

              <div style={{ textAlign: 'center', marginTop: '12px' }}>
                <button
                  type="button"
                  className="auth-inline-action"
                  onClick={() => {
                    setVerificationSentTo('');
                    setResendStatus('');
                    setErrorMessage('');
                  }}
                >
                  Use a different email address
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              <div className="auth-form-group">
                <label className="auth-label" htmlFor="register-name">
                  Full Name
                </label>
                <input
                  id="register-name"
                  type="text"
                  className="auth-input"
                  placeholder="Satya"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={submitting}
                  autoComplete="name"
                  required
                />
              </div>

              <div className="auth-form-group">
                <label className="auth-label" htmlFor="register-email">
                  Email Address
                </label>
                <input
                  id="register-email"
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
                <label className="auth-label" htmlFor="register-password">
                  Password
                </label>
                <PasswordInput
                  id="register-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  autoComplete="new-password"
                  required
                />
                <span className="auth-password-help">Minimum 8 characters (passphrases welcome).</span>
              </div>

              <div className="auth-form-group">
                <label className="auth-label" htmlFor="register-confirm-password">
                  Confirm Password
                </label>
                <PasswordInput
                  id="register-confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={submitting}
                  autoComplete="new-password"
                  required
                />
              </div>

              <button
                type="submit"
                className="auth-button"
                disabled={submitting}
              >
                <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
                <span aria-hidden="true">→</span>
              </button>
            </form>
          )}

          <div className="auth-footer">
            Already have an account?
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
