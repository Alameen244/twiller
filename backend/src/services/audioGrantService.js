import AudioUploadGrant from '../models/audioUploadGrantModel.js';
import { AUDIO_LIMITS } from '../constants/audioLimits.js';

export const createUploadGrant = async (userId) => {
  const expiresAt = new Date(Date.now() + AUDIO_LIMITS.UPLOAD_GRANT_VALID_MINUTES * 60 * 1000);
  await AudioUploadGrant.findOneAndUpdate(
    { user: userId },
    { expiresAt },
    { upsert: true, setDefaultsOnInsert: true },
  );
  return expiresAt;
};

export const hasUploadGrant = async (userId) =>
  Boolean(await AudioUploadGrant.exists({ user: userId, expiresAt: { $gt: new Date() } }));
 
// Atomic delete ensures a grant can only be consumed once
export const consumeUploadGrant = async (userId) => {
  const grant = await AudioUploadGrant.findOneAndDelete({
    user: userId,
    expiresAt: { $gt: new Date() },
  });
  return Boolean(grant);
};
