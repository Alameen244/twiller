const MESSAGES = {
  "auth/invalid-phone-number": "Enter a valid phone number.",
  "auth/too-many-requests": "Too many attempts. Try again later.",
  "auth/invalid-verification-code": "That code is incorrect.",
  "auth/code-expired": "That code has expired. Request a new one.",
  "auth/credential-already-in-use": "This number is linked to another account.",
  "auth/provider-already-linked": "A phone number is already linked to this account.",
  "auth/requires-recent-login": "Please log out and log in again, then retry.",
  "auth/captcha-check-failed": "Captcha check failed. Please try again.",
  TWILIO_UNVERIFIED_NUMBER:
    "This app uses Twilio trial credits, so SMS OTPs can only be sent to Twilio-verified numbers. Please enter a verified number to receive the OTP.",
};

export const getPhoneErrorMessage = (e, t) => {
  const code = e?.code || e?.response?.data?.code;
  if (t && code) {
    const key = `phoneErrors.${code}`;
    const translated = t(key);
    if (translated !== key) return translated;
  }
  return (
    MESSAGES[code] ||
    e?.response?.data?.message ||
    e?.message ||
    (t ? t("phoneErrors.default") : "Something went wrong.")
  );
};
