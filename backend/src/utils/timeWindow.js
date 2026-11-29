import 'dotenv/config';
import { getISTMinutesOfDay } from './istDate.js';

// Dev-only bypass; ignored in production
const isBypassEnabled = () =>
  process.env.BYPASS_TIME_WINDOWS === 'true' && process.env.NODE_ENV !== 'production';

export const isWithinTimeWindow = ({ startHour, endHour }, date = new Date()) => {
  if (isBypassEnabled()) return true;
  const minutes = getISTMinutesOfDay(date);
  return minutes >= startHour * 60 && minutes < endHour * 60;
};
