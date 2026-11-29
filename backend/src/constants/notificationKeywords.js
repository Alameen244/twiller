export const NOTIFICATION_KEYWORDS = ["cricket", "science"];

// Omit the "g" flag so repeated .test() calls don't keep stateful lastIndex
export const NOTIFICATION_KEYWORD_REGEX = new RegExp(
  `\\b(${NOTIFICATION_KEYWORDS.join("|")})\\b`,
  "i"
);

export const findNotificationKeyword = (text) => {
  if (typeof text !== "string" || !text) return null;
  const match = text.match(NOTIFICATION_KEYWORD_REGEX);
  return match ? match[1].toLowerCase() : null;
};

export const NOTIFICATION_TTL_SECONDS = 30 * 24 * 60 * 60;
