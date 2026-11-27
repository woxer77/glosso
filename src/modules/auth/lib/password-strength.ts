import type { PasswordStrengthResult, PasswordStrengthStatus } from "../types/password-strength";

export type { PasswordStrengthStatus, PasswordStrengthResult };
export type PasswordStrengthLevel = Exclude<PasswordStrengthResult["status"], "idle">;

export function calculatePasswordStrength(password: string): PasswordStrengthResult {
  if (!password) {
    return {
      score: 0,
      label: "",
      status: "idle",
      colorClass: "",
      requirements: { minLength: false, mixedCase: false, number: false, specialChar: false },
    };
  }

  const minLength = password.length >= 8;
  const mixedCase = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const number = /\d/.test(password);
  const specialChar = /[^A-Za-z0-9]/.test(password);
  const criteriaPassed = [minLength, mixedCase, number, specialChar].filter(Boolean).length;

  // Short passwords under 6 characters are capped to prevent premature score inflation
  let score = 1;
  if (password.length < 6) {
    score = 1;
  } else if (!minLength) {
    score = Math.min(2, Math.max(1, criteriaPassed));
  } else if (criteriaPassed <= 1) {
    score = 2;
  } else if (criteriaPassed === 2) {
    score = 3;
  } else if (criteriaPassed === 3) {
    score = 4;
  } else {
    score = 5;
  }

  const status: PasswordStrengthLevel = score <= 2 ? "weak" : score <= 4 ? "medium" : "strong";
  const label: PasswordStrengthStatus = score <= 2 ? "Weak" : score <= 4 ? "Medium" : "Strong";
  const colorClass =
    status === "weak"
      ? "text-status-weak"
      : status === "medium"
      ? "text-status-medium"
      : "text-status-strong";

  return {
    score,
    label,
    status,
    colorClass,
    requirements: { minLength, mixedCase, number, specialChar },
  };
}
