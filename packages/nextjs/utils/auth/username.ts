/** 2–32 chars; letters, numbers, underscore, hyphen, CJK. */
const USERNAME_RE = /^[\w\u4e00-\u9fa5-]+$/;

export function normalizeUsername(input: string): string {
  return input.trim();
}

export function usernameKey(input: string): string {
  return normalizeUsername(input).toLowerCase();
}

export function isValidUsername(input: string): boolean {
  const s = normalizeUsername(input);
  if (s.length < 2 || s.length > 32) return false;
  return USERNAME_RE.test(s);
}
