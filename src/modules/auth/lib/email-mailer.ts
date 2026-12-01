import { Resend } from "resend";
import { env } from "@/lib/env";
import { ExternalServiceError } from "@/lib/errors";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getResendConfig(): { apiKey: string; from: string } {
  // Touch env proxy so standalone tsx scripts load .env automatically
  void env.NODE_ENV;
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey) {
    throw new ExternalServiceError("Resend", "RESEND_API_KEY is not configured");
  }
  if (!from) {
    throw new ExternalServiceError("Resend", "EMAIL_FROM is not configured");
  }

  return { apiKey, from };
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<{ id: string }> {
  const { apiKey, from } = getResendConfig();
  const resend = new Resend(apiKey);

  const { data, error } = await resend.emails.send({
    from,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });

  if (error || !data?.id) {
    throw new ExternalServiceError(
      "Resend",
      error?.message || "Failed to send transactional email",
      error
    );
  }

  return { id: data.id };
}

export async function sendVerificationEmail(to: string, verifyUrl: string): Promise<void> {
  const safeUrl = escapeHtml(verifyUrl);
  await sendTransactionalEmail({
    to,
    subject: "Verify your Glosso email address",
    text: [
      "Welcome to Glosso!",
      "",
      "Please verify your email address by opening the link below:",
      verifyUrl,
      "",
      "This link expires in 24 hours. If you did not create a Glosso account, you can ignore this email.",
    ].join("\n"),
    html: [
      `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">`,
      `<h2 style="margin:0 0 12px;font-size:20px;">Verify your email address</h2>`,
      `<p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#475569;">`,
      `Welcome to Glosso! Click the button below to verify your email address and activate your workspace.`,
      `</p>`,
      `<a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#f59e0b;color:#111827;font-weight:600;text-decoration:none;border-radius:8px;font-size:14px;">Verify Email</a>`,
      `<p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#64748b;">`,
      `Or copy this link into your browser:<br/><a href="${safeUrl}" style="color:#d97706;word-break:break-all;">${safeUrl}</a>`,
      `</p>`,
      `<p style="margin:16px 0 0;font-size:12px;color:#94a3b8;">This link expires in 24 hours.</p>`,
      `</div>`,
    ].join(""),
  });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  const safeUrl = escapeHtml(resetUrl);
  await sendTransactionalEmail({
    to,
    subject: "Reset your Glosso password",
    text: [
      "You requested a password reset for your Glosso account.",
      "",
      "Open the link below to set a new password:",
      resetUrl,
      "",
      "This link expires in 30 minutes. If you did not request a reset, you can safely ignore this email.",
    ].join("\n"),
    html: [
      `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">`,
      `<h2 style="margin:0 0 12px;font-size:20px;">Reset your password</h2>`,
      `<p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#475569;">`,
      `We received a request to reset the password for your Glosso account. Click the button below to choose a new password.`,
      `</p>`,
      `<a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#f59e0b;color:#111827;font-weight:600;text-decoration:none;border-radius:8px;font-size:14px;">Reset Password</a>`,
      `<p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#64748b;">`,
      `Or copy this link into your browser:<br/><a href="${safeUrl}" style="color:#d97706;word-break:break-all;">${safeUrl}</a>`,
      `</p>`,
      `<p style="margin:16px 0 0;font-size:12px;color:#94a3b8;">This link expires in 30 minutes.</p>`,
      `</div>`,
    ].join(""),
  });
}
