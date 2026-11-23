export interface PasswordStrengthResult {
  score: number;
  label: string;
  status: "idle" | "weak" | "medium" | "strong";
  requirements: {
    minLength: boolean;
    mixedCase: boolean;
    number: boolean;
    specialChar: boolean;
  };
}
