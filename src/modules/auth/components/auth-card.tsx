"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Headphones } from "lucide-react";
import { useTranslation } from "@/modules/i18n";
import { ForgotState } from "./forgot-state";
import { ResetPasswordState } from "./reset-password-state";
import { SignInState } from "./sign-in-state";
import { SignUpState } from "./sign-up-state";
import { VerifyPendingState } from "./verify-pending-state";

export type AuthMode =
  | "sign-in"
  | "sign-up"
  | "forgot"
  | "verify-pending"
  | "reset-password";

interface AuthCardProps {
  initialMode?: AuthMode;
  initialEmail?: string;
  resetToken?: string;
  verifyError?: string | null;
  oauthError?: string | null;
}

function resolveOAuthErrorKey(code: string | null | undefined) {
  switch (code) {
    case "provider_not_configured":
      return "auth.oauthProviderNotConfigured" as const;
    case "invalid_state":
      return "auth.oauthInvalidState" as const;
    case "access_denied":
      return "auth.oauthAccessDenied" as const;
    case "email_not_verified":
      return "auth.oauthEmailNotVerified" as const;
    default:
      return "auth.oauthFailed" as const;
  }
}

export function AuthCard({
  initialMode = "sign-in",
  initialEmail = "",
  resetToken = "",
  verifyError = null,
  oauthError = null,
}: AuthCardProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const [mode, setMode] = useState<AuthMode>(
    verifyError === "invalid_or_expired" ? "verify-pending" : initialMode
  );
  const [pendingEmail, setPendingEmail] = useState(initialEmail);

  useEffect(() => {
    if (verifyError === "invalid_or_expired") {
      setMode("verify-pending");
    } else {
      setMode(initialMode);
    }
  }, [initialMode, verifyError]);

  useEffect(() => {
    if (initialEmail) {
      setPendingEmail(initialEmail);
    }
  }, [initialEmail]);

  const handleVerificationPending = (email: string) => {
    setPendingEmail(email);
    setMode("verify-pending");
  };

  const handleBackToSignIn = () => {
    if (mode === "reset-password") {
      router.push("/auth");
      return;
    }
    setMode("sign-in");
  };

  return (
    <main className="w-full max-w-[460px] mx-auto my-auto z-10 transition-all duration-200">
      <div className="bg-surface dark:bg-[#1c1a17] bg-white border border-border dark:border-[#2e2823] border-[#e2e8f0] rounded-xl shadow-xl p-6 sm:p-8 relative transition-all duration-200">
        <header className="flex items-center justify-between pb-6 mb-6 border-b border-border dark:border-[#2e2823] border-[#e2e8f0]">
          <Link href="/auth" className="flex items-center gap-2.5 cursor-pointer" title={t("common.glossoHome")}>
            <div className="w-9 h-9 rounded-lg bg-[#f59e0b] bg-brand flex items-center justify-center text-[#1c1a17] text-brand-fg shadow-sm">
              <Headphones className="w-5 h-5" />
            </div>
            <span className="font-heading font-extrabold text-lg sm:text-xl tracking-tight text-text dark:text-[#fbfaf8] text-[#0f172a]">
              GLOSSO
            </span>
          </Link>

          <div>
            <button
              type="button"
              id="header-switch-mode-btn"
              onClick={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}
              className="header-switch-mode-btn text-xs sm:text-sm font-semibold text-[#f59e0b] hover:text-[#d97706] px-2.5 py-1.5 rounded-lg hover:bg-surface-subtle dark:hover:bg-[#231f1a] hover:bg-[#f1f5f9] transition-colors cursor-pointer"
            >
              {mode === "sign-in" ? t("auth.createAccount") : t("auth.signInShort")}
            </button>
          </div>
        </header>

        {verifyError === "invalid_or_expired" && mode === "verify-pending" && (
          <div
            id="verify-error-banner"
            role="alert"
            className="mb-5 p-3 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive dark:text-[#fb7185] text-xs flex items-center gap-2.5"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{t("auth.verifyTokenInvalidOrExpired")}</span>
          </div>
        )}

        {oauthError && (
          <div
            id="oauth-error-banner"
            role="alert"
            className="mb-5 p-3 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive dark:text-[#fb7185] text-xs flex items-center gap-2.5"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{t(resolveOAuthErrorKey(oauthError))}</span>
          </div>
        )}

        {mode === "sign-in" && (
          <SignInState
            onForgotPassword={() => setMode("forgot")}
            onVerificationRequired={handleVerificationPending}
          />
        )}
        {mode === "sign-up" && (
          <SignUpState onVerificationPending={handleVerificationPending} />
        )}
        {mode === "forgot" && <ForgotState onBackToSignIn={handleBackToSignIn} />}
        {mode === "verify-pending" && (
          <VerifyPendingState
            initialEmail={pendingEmail}
            onBackToSignIn={handleBackToSignIn}
          />
        )}
        {mode === "reset-password" && (
          <ResetPasswordState
            token={resetToken}
            onBackToSignIn={handleBackToSignIn}
          />
        )}
      </div>
    </main>
  );
}
