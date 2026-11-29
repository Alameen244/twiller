import rateLimit from 'express-rate-limit';

const buildLimiter = (max, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

export const loginSessionRateLimiter = buildLimiter(
  20,
  'Too many login attempts. Please try again after 15 minutes.',
);

// Kept tight to protect Brevo's 300/day free email quota
export const loginOtpRateLimiter = buildLimiter(
  5,
  'Too many OTP requests. Please try again after 15 minutes.',
);
