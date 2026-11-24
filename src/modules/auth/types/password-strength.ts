export type PasswordStrengthStatus = "Weak" | "Medium" | "Strong";

export interface PasswordStrengthResult {
  score: number;
  label: PasswordStrengthStatus | "";
  status: "idle" | "weak" | "medium" | "strong";
  colorClass: string;
  requirements: {
    minLength: boolean;
    mixedCase: boolean;
    number: boolean;
    specialChar: boolean;
  };
}
