export const NOTIFICATION_KEYWORDS = ["cricket", "science"];

// Letter-only boundaries catch _science_ / #SCIENCE / science2026 while ignoring "conscience"
export const NOTIFICATION_KEYWORD_REGEX = new RegExp(
  `(?<![\\p{L}])(${NOTIFICATION_KEYWORDS.join("|")})(?![\\p{L}])`,
  "iu"
);

export const findNotificationKeyword = (text) => {
  if (typeof text !== "string" || !text) return null;
  const normalized = text.normalize("NFKC");
  const match = normalized.match(NOTIFICATION_KEYWORD_REGEX);
  return match ? match[1].toLowerCase() : null;
};

export const NOTIFICATION_TTL_SECONDS = 30 * 24 * 60 * 60;
