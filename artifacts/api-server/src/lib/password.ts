import { randomBytes } from "crypto";

const UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWERCASE = "abcdefghijklmnopqrstuvwxyz";
const NUMBERS = "0123456789";
const SYMBOLS = "!@#$%^&*()_+-=[]{}|;:,.<>?";

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

export interface StrengthResult {
  strength: "weak" | "fair" | "good" | "strong" | "very-strong";
  score: number;
  entropy: number;
  feedback: string[];
  crackTime: string;
}

function cryptoRandIndex(max: number): number {
  const buf = randomBytes(4);
  return buf.readUInt32BE(0) % max;
}

export function generatePasswordSync(opts: PasswordOptions): string {
  const { length, uppercase, lowercase, numbers, symbols } = opts;

  let charset = "";
  if (uppercase) charset += UPPERCASE;
  if (lowercase) charset += LOWERCASE;
  if (numbers) charset += NUMBERS;
  if (symbols) charset += SYMBOLS;

  if (!charset) charset = LOWERCASE;

  const arr: string[] = [];
  for (let i = 0; i < length; i++) {
    arr.push(charset[cryptoRandIndex(charset.length)]);
  }

  // Guarantee at least one from each required charset
  const required: { char: string; pos: number }[] = [];
  let insertPos = 0;
  if (uppercase) required.push({ char: UPPERCASE[cryptoRandIndex(UPPERCASE.length)], pos: insertPos++ });
  if (lowercase) required.push({ char: LOWERCASE[cryptoRandIndex(LOWERCASE.length)], pos: insertPos++ });
  if (numbers) required.push({ char: NUMBERS[cryptoRandIndex(NUMBERS.length)], pos: insertPos++ });
  if (symbols) required.push({ char: SYMBOLS[cryptoRandIndex(SYMBOLS.length)], pos: insertPos++ });

  for (const { char, pos } of required) {
    if (pos < arr.length) arr[pos] = char;
  }

  // Shuffle using Fisher-Yates
  for (let i = arr.length - 1; i > 0; i--) {
    const j = cryptoRandIndex(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr.join("");
}

export function checkStrength(password: string): StrengthResult {
  let score = 0;
  const feedback: string[] = [];

  const len = password.length;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  // Length scoring
  if (len >= 8) score += 1;
  if (len >= 12) score += 1;
  if (len >= 16) score += 1;
  if (len >= 24) score += 1;

  // Character variety
  if (hasUpper) score += 1;
  if (hasLower) score += 1;
  if (hasNumber) score += 1;
  if (hasSymbol) score += 2;

  // Feedback
  if (len < 8) feedback.push("Use at least 8 characters");
  if (!hasUpper) feedback.push("Add uppercase letters");
  if (!hasLower) feedback.push("Add lowercase letters");
  if (!hasNumber) feedback.push("Add numbers");
  if (!hasSymbol) feedback.push("Add symbols for extra strength");
  if (len < 12) feedback.push("Consider using 12+ characters");

  // Entropy
  let charsetSize = 0;
  if (hasUpper) charsetSize += 26;
  if (hasLower) charsetSize += 26;
  if (hasNumber) charsetSize += 10;
  if (hasSymbol) charsetSize += 32;
  if (charsetSize === 0) charsetSize = 26;

  const entropy = len * Math.log2(charsetSize);

  // Strength label
  let strength: StrengthResult["strength"];
  if (score <= 2) strength = "weak";
  else if (score <= 4) strength = "fair";
  else if (score <= 6) strength = "good";
  else if (score <= 8) strength = "strong";
  else strength = "very-strong";

  // Crack time estimate (10B guesses/sec, modern GPU cluster)
  const combinations = Math.pow(charsetSize, len);
  const seconds = combinations / 1e10 / 2;

  let crackTime: string;
  if (seconds < 1) crackTime = "Instantly";
  else if (seconds < 60) crackTime = `${Math.round(seconds)} seconds`;
  else if (seconds < 3600) crackTime = `${Math.round(seconds / 60)} minutes`;
  else if (seconds < 86400) crackTime = `${Math.round(seconds / 3600)} hours`;
  else if (seconds < 31536000) crackTime = `${Math.round(seconds / 86400)} days`;
  else if (seconds < 31536000 * 1000) crackTime = `${Math.round(seconds / 31536000)} years`;
  else if (seconds < 31536000 * 1e6) crackTime = `${(seconds / 31536000 / 1000).toFixed(0)}K years`;
  else crackTime = "Centuries+";

  return {
    strength,
    score,
    entropy: Math.round(entropy * 10) / 10,
    feedback,
    crackTime,
  };
}
