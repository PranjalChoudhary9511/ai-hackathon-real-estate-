/** Verhoeff checksum — the algorithm UIDAI uses for the last digit of an Aadhaar number. */
const d = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const p = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

export function verhoeffValid(num: string) {
  if (!/^\d+$/.test(num)) return false;
  let c = 0;
  const digits = num.split("").reverse().map(Number);
  for (let i = 0; i < digits.length; i++) c = d[c]![p[i % 8]![digits[i]!]!]!;
  return c === 0;
}

/** Aadhaar: 12 digits, cannot start with 0 or 1, Verhoeff-valid. */
export function isValidAadhaar(raw: string) {
  const n = raw.replace(/\s+/g, "");
  return /^[2-9]\d{11}$/.test(n) && verhoeffValid(n);
}

export const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export function maskPan(pan: string) {
  return `${pan.slice(0, 5)}••••${pan.slice(-1)}`;
}

/** Sandbox numbers that pass the checksum, shown as hints in the UI. */
export const SANDBOX_AADHAAR = "999999990019";
export const SANDBOX_OTP = "123456";
