import "dotenv/config";
import twilio from "twilio";

const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN,TWILIO_VERIFY_SERVICE_SID } = process.env;
if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_VERIFY_SERVICE_SID) {
  throw new Error("Missing TWILIO_* values in backend .env");
}

export const verifyService = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
  .verify.v2.services(TWILIO_VERIFY_SERVICE_SID);

export const TWILIO_UNVERIFIED_RESPONSE = {
  code: "TWILIO_UNVERIFIED_NUMBER",
  message:
    "This app uses Twilio trial credits, so SMS OTPs can only be sent to Twilio-verified numbers. Please enter a verified number to receive the OTP.",
};
