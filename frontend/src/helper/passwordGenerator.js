const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

// Skip bytes >= 208 (256 % 52) to avoid modulo bias
const BYTE_LIMIT = 256 - (256 % LETTERS.length);

const randomLetters = (length) => {
  const result = [];
  while (result.length < length) {
    const bytes = new Uint8Array(length * 2);
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte < BYTE_LIMIT && result.length < length) {
        result.push(LETTERS[byte % LETTERS.length]);
      }
    }
  }
  return result.join('');
};

export const generateLettersPassword = (length = 16) => {
  const size = Math.max(length, 8);
  let password;
  do {
    password = randomLetters(size);
  } while (!/[A-Z]/.test(password) || !/[a-z]/.test(password));
  return password;
};
