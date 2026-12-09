// Indian mobile numbers: "+91 98765 43210", "919876543210", "09876543210" → "9876543210".
// Returns null when it is not a valid 10-digit mobile number (same rule as the backend).
export const normalizeMobile = (value) => {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
};
