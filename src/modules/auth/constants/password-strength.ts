export const PASSWORD_SEGMENT_COLORS = {
  weak: "bg-[#fb7185] bg-status-weak",
  medium: "bg-[#fbbf24] bg-status-medium",
  strong: "bg-[#34d399] bg-status-strong",
} as const;

export const PASSWORD_TEXT_COLORS = {
  weak: "text-[#fb7185] text-status-weak",
  medium: "text-[#fbbf24] text-status-medium",
  strong: "text-[#34d399] text-status-strong",
} as const;

export const PASSWORD_REQUIREMENTS_CONFIG = [
  { id: "req-len", key: "minLength", text: "At least 8 characters" },
  { id: "req-upper", key: "mixedCase", text: "Uppercase & lowercase letters" },
  { id: "req-num", key: "number", text: "At least one number" },
  { id: "req-spec", key: "specialChar", text: "At least one special symbol" },
] as const;

export type PasswordRequirementKey = (typeof PASSWORD_REQUIREMENTS_CONFIG)[number]["key"];
