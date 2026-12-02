/**
 * Authentication API Service
 * Interacts with backend cookie-session auth endpoints.
 * Never stores tokens or passwords in localStorage.
 */

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

async function authFetch(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    credentials: 'include',
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const authApi = {
  /**
   * Register a new user account.
   */
  async register({ name, email, password }) {
    return authFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },

  /**
   * Verify email address using token from verification email.
   */
  async verifyEmail(token) {
    return authFetch('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },

  /**
   * Resend verification email to an unverified account.
   */
  async resendVerification(email) {
    return authFetch('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  /**
   * Log in with email and password.
   */
  async login({ email, password }) {
    return authFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  /**
   * Fetch currently authenticated user via session cookie.
   */
  async getMe() {
    return authFetch('/auth/me', {
      method: 'GET',
    });
  },

  /**
   * Terminate current session and clear cookie.
   */
  async logout() {
    return authFetch('/auth/logout', {
      method: 'POST',
    });
  },

  /**
   * Request password reset link.
   */
  async forgotPassword(email) {
    return authFetch('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  /**
   * Reset password using token.
   */
  async resetPassword({ token, password }) {
    return authFetch('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  },
};
