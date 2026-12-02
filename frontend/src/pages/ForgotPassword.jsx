import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../services/authApi';
import hookpalLogo from '../assets/hookpal-logo.png';
import './Auth.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      setSubmitted(true);
    } catch {
      setSubmitted(true);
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
              Secure Account<br />
              Recovery.
            </h2>
            <p className="auth-visual-sub">
              We&apos;ll send a time-limited reset link to your email so you can regain access safely.
            </p>
          </div>
        </div>

        <div className="auth-form-panel">
          <Link to="/" className="auth-brand-row">
            <img src={hookpalLogo} alt="" className="auth-brand-logo" />
            <span className="auth-brand-name">HookPal</span>
          </Link>

          <h1 className="auth-title">Reset your password</h1>
          <p className="auth-subtitle">
            Enter your email address and we&apos;ll send you instructions to reset your password.
          </p>

          {submitted ? (
            <div>
              <div className="auth-alert-success" role="status">
                If an account exists for {email}, a password reset link has been sent. Please check your inbox and spam folder.
              </div>

              <div className="auth-footer" style={{ borderTop: 'none', paddingTop: 0 }}>
                <Link to="/login" style={{ color: '#4B0082', fontWeight: 600 }}>
                  &larr; Return to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <>
              {errorMessage && (
                <div className="auth-alert-error" role="alert">
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} className="auth-form" noValidate>
                <div className="auth-form-group">
                  <label className="auth-label" htmlFor="forgot-email">
                    Email Address
                  </label>
                  <input
                    id="forgot-email"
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

                <button
                  type="submit"
                  className="auth-button"
                  disabled={submitting}
                >
                  <span>{submitting ? 'Sending link...' : 'Send reset link'}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </form>

              <div className="auth-footer">
                Remember your password?
                <Link to="/login">Sign in</Link>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="auth-page-copyright">
        &copy; {new Date().getFullYear()} HookPal. All rights reserved.
      </div>
    </div>
  );
}
