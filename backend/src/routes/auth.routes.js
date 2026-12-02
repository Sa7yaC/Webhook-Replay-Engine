import express from 'express';
import {
    register,
    verifyEmail,
    resendVerification,
    login,
    me,
    logout,
    forgotPassword,
    resetPassword,
} from '../controllers/auth.controller.js';
import {
    loginLimiter,
    registerLimiter,
    passwordResetLimiter,
    verificationLimiter,
} from '../middleware/rateLimit.middleware.js';
import { validateCsrfOrigin } from '../middleware/auth.middleware.js';

const router = express.Router();

router.post('/register', validateCsrfOrigin, registerLimiter, register);
router.post('/verify-email', validateCsrfOrigin, verificationLimiter, verifyEmail);
router.post('/resend-verification', validateCsrfOrigin, verificationLimiter, resendVerification);
router.post('/login', validateCsrfOrigin, loginLimiter, login);
router.post('/logout', validateCsrfOrigin, logout);
router.get('/me', me);
router.post('/forgot-password', validateCsrfOrigin, passwordResetLimiter, forgotPassword);
router.post('/reset-password', validateCsrfOrigin, passwordResetLimiter, resetPassword);

export default router;
