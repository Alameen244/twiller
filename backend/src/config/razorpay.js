import 'dotenv/config';
import Razorpay from 'razorpay';

let instance = null;

// Lazy-init so missing Razorpay keys fail on checkout instead of crashing server boot.
export const getRazorpay = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error('RAZORPAY_KEYS_MISSING');
  }
  if (!instance) {
    instance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return instance;
};
