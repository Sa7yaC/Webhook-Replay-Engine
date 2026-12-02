import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/authApi';
import hookpalLogo from '../assets/hookpal-logo.png';
import './Auth.css';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { verifyEmail } = useAuth();

  const [status, setStatus] = useState(token ? 'verifying' : 'error'); // verifying | success | error
  const [message, setMessage] = useState(
    token ? 'Confirming your email address...' : 'Verification link is missing or invalid.'
  );
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');

  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!token || attemptedRef.current) return;
    attemptedRef.current = true;

    let redirectTimer;
    verifyEmail(token)
      .then(() => {
        setStatus('success');
        setMessage('Your email has been verified! Redirecting to your dashboard...');
        redirectTimer = setTimeout(() => {
          navigate('/dashboard', { replace: true });
        }, 1800);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.message || 'Verification link is invalid or has expired.');
      });

    return () => {
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [token, verifyEmail, navigate]);

  const handleResend = async (e) => {
    e.preventDefault();
    setResendMessage('');
    setResendError('');

    if (!resendEmail.trim()) {
      setResendError('Please enter your registered email address.');
      return;
    }

    setResending(true);
    try {
      const res = await authApi.resendVerification(resendEmail.trim());
      setResendMessage(res.message || 'Verification email sent. Please check your inbox.');
    } catch (err) {
      setResendError(err.message || 'Could not resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-split-card">
        <div className="auth-visual-panel">
          <div className="auth-visual-curtains" aria-hidden="true" />
          <div className="auth-visual-content">
            <h2 className="auth-visual-headline">
              Verified Access.<br />
              Real Developers Only.
            </h2>
            <p className="auth-visual-sub">
              Confirming your email protects your webhook endpoints, API keys, and replay logs.
            </p>
          </div>
        </div>

        <div className="auth-form-panel">
          <Link to="/" className="auth-brand-row">
            <img src={hookpalLogo} alt="" className="auth-brand-logo" />
            <span className="auth-brand-name">HookPal</span>
          </Link>

          <h1 className="auth-title">
            {status === 'success'
              ? 'Email verified'
              : status === 'error'
                ? 'Verification failed'
                : 'Verifying your email'}
          </h1>
          <p className="auth-subtitle">
            {status === 'verifying'
              ? 'Hold on a moment while we activate your HookPal account.'
              : status === 'success'
                ? 'Your workspace is ready.'
                : 'This link may have expired or already been used.'}
          </p>

          {status === 'verifying' && (
            <div className="auth-verify-box" role="status">
              {message}
            </div>
          )}

          {status === 'success' && (
            <>
              <div className="auth-alert-success" role="status">
                {message}
              </div>
              <Link to="/dashboard" className="auth-button" style={{ textDecoration: 'none' }}>
                <span>Go to Dashboard</span>
                <span aria-hidden="true">→</span>
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="auth-alert-error" role="alert">
                {message}
              </div>

              {resendMessage && (
                <div className="auth-alert-success" role="status">
                  {resendMessage}
                </div>
              )}

              {resendError && (
                <div className="auth-alert-error" role="alert">
                  {resendError}
                </div>
              )}

              <form onSubmit={handleResend} className="auth-form" noValidate>
                <div className="auth-form-group">
                  <label className="auth-label" htmlFor="resend-verify-email">
                    Need a new verification link?
                  </label>
                  <input
                    id="resend-verify-email"
                    type="email"
                    className="auth-input"
                    placeholder="you@example.com"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    disabled={resending}
                    autoComplete="email"
                    required
                  />
                </div>
                <button type="submit" className="auth-button" disabled={resending}>
                  <span>{resending ? 'Sending link...' : 'Resend Verification Email'}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </form>
            </>
          )}

          <div className="auth-footer">
            Back to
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
