export const AUDIO_LIMITS = {
  MAX_DURATION_SECONDS: 300,
  MAX_FILE_SIZE_BYTES: 100 * 1024 * 1024,
  UPLOAD_GRANT_VALID_MINUTES: 15,
};

// Base MIME types accepted (codecs param stripped before matching)
export const ALLOWED_AUDIO_MIME_TYPES = [
  'audio/webm',
  'video/webm', // some browsers tag audio-only WebM as video/webm
  'audio/ogg',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/aac',
];
