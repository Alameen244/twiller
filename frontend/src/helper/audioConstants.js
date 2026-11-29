export const AUDIO_LIMITS = {
  MAX_DURATION_SECONDS: 300,
  MAX_RECORD_SECONDS: 299, // stop 1s early so rounding doesn't trip the 300s server cap
  MAX_FILE_SIZE_BYTES: 100 * 1024 * 1024,
};

export const AUDIO_WINDOW_LABEL = '2:00 PM and 7:00 PM IST';

export const RECORDER_MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
];

export const formatDuration = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(s / 60);
  const seconds = String(s % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
};

export const formatFileSize = (bytes) => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};
