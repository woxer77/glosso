export const SESSION_COOKIE_NAME = "glosso_session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days
export const EMAIL_VERIFICATION_TTL_MINUTES = 1440; // 24 hours
export const PASSWORD_RESET_TTL_MINUTES = 30;

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};
