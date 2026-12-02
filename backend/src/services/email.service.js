/**
 * Email Service
 * Integrates with Resend HTTP API (POST https://api.resend.com/emails)
 * Docs: https://resend.com/docs/api-reference/emails/send-email
 */

const RESEND_API_ENDPOINT = 'https://api.resend.com/emails';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const isDev = process.env.NODE_ENV !== 'production';
const LOG_DEV_EMAILS = process.env.LOG_DEV_EMAILS === 'true' || isDev;

const escapeHtml = (value = '') =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

/**
 * Send an email via Resend REST API, or log in local dev when RESEND_API_KEY is unset.
 *
 * @param {{ to: string, subject: string, html: string, text: string, tags?: Array<{ name: string, value: string }>, devLogLabel: string, devActionUrl: string }} params
 */
const sendTransactionalEmail = async ({
    to,
    subject,
    html,
    text,
    tags,
    devLogLabel,
    devActionUrl,
}) => {
    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HookPal <onboarding@resend.dev>';

    if (!apiKey) {
        if (isDev) {
            if (LOG_DEV_EMAILS) {
                console.log(`[Dev Email Service] ${devLogLabel} for ${to}: ${devActionUrl}`);
            }
            return { success: true, provider: 'dev-log' };
        }

        const err = new Error('Email service is not configured. Set RESEND_API_KEY to send emails.');
        err.statusCode = 500;
        throw err;
    }

    const payload = {
        from: fromEmail,
        to: [to],
        subject,
        html,
        text,
        ...(tags ? { tags } : {}),
    };

    const response = await fetch(RESEND_API_ENDPOINT, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'User-Agent': 'HookPal/1.0',
        },
        body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        const providerMsg = data?.message || data?.error?.message || `Resend API failed (${response.status})`;
        const err = new Error(`Unable to send email: ${providerMsg}`);
        err.statusCode = response.status >= 400 && response.status < 500 ? 400 : 502;
        throw err;
    }

    return {
        success: true,
        provider: 'resend',
        id: data?.id,
    };
};

/**
 * Send an email verification link via Resend.
 * @param {{ email: string, token: string, name?: string }} param0
 */
export const sendVerificationEmail = async ({ email, token, name }) => {
    const verificationUrl = `${FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}`;
    const safeName = escapeHtml(name || 'there');
    const safeUrl = escapeHtml(verificationUrl);

    const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#000000;padding:24px 28px;">
              <span style="font-size:20px;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">HookPal</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px;color:#111827;">
              <h1 style="margin:0 0 12px 0;font-size:22px;font-weight:700;color:#000000;">Verify your email address</h1>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#3f3f46;">
                Hi ${safeName}, thanks for signing up for HookPal. Confirm your email address below to activate your workspace and start capturing webhooks.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td style="border-radius:9999px;background-color:#4B0082;">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">
                      Verify Email Address
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#71717a;">
                This verification link expires in 24 hours. If you did not create a HookPal account, you can safely ignore this email.
              </p>
              <p style="margin:16px 0 0 0;font-size:12px;line-height:1.5;color:#71717a;word-break:break-all;">
                Or copy and paste this link into your browser:<br />
                <a href="${safeUrl}" style="color:#4B0082;">${safeUrl}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

    const text = `Hi ${name || 'there'},\n\nVerify your HookPal email address by opening this link:\n${verificationUrl}\n\nThis link expires in 24 hours.`;

    return sendTransactionalEmail({
        to: email,
        subject: 'Verify your HookPal email address',
        html,
        text,
        tags: [{ name: 'category', value: 'email_verification' }],
        devLogLabel: 'Verification email',
        devActionUrl: verificationUrl,
    });
};

/**
 * Send a password reset link via Resend.
 * @param {{ email: string, token: string }} param0
 */
export const sendPasswordResetEmail = async ({ email, token }) => {
    const resetUrl = `${FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;
    const safeUrl = escapeHtml(resetUrl);

    const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#000000;padding:24px 28px;">
              <span style="font-size:20px;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">HookPal</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px;color:#111827;">
              <h1 style="margin:0 0 12px 0;font-size:22px;font-weight:700;color:#000000;">Reset your password</h1>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#3f3f46;">
                We received a request to reset the password for your HookPal account. Click below to set a new password.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td style="border-radius:9999px;background-color:#4B0082;">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:13px;line-height:1.5;color:#71717a;">
                This reset link expires in 1 hour. If you did not request this, you can safely ignore this email.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

    const text = `Reset your HookPal password using this link:\n${resetUrl}\n\nThis link expires in 1 hour.`;

    return sendTransactionalEmail({
        to: email,
        subject: 'Reset your HookPal password',
        html,
        text,
        tags: [{ name: 'category', value: 'password_reset' }],
        devLogLabel: 'Password reset link',
        devActionUrl: resetUrl,
    });
};
