"use client";

import { useTranslation } from "@/modules/i18n";
import { OAuthButtons } from "./oauth-buttons";
import { SignInForm } from "./sign-in-form";

interface SignInStateProps {
  onForgotPassword: () => void;
  onVerificationRequired?: (email: string) => void;
}

export function SignInState({
  onForgotPassword,
  onVerificationRequired,
}: SignInStateProps) {
  const { t } = useTranslation();

  return (
    <section id="state-signin" className="state-signin auth-state block">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold font-heading text-text dark:text-[#fbfaf8] text-[#0f172a] tracking-tight">
          {t("auth.welcomeBack")}
        </h1>
        <p className="text-xs sm:text-sm text-text-muted dark:text-[#c2b9ac] text-[#64748b] mt-1.5 leading-relaxed">
          {t("auth.signInSubtitle")}
        </p>
      </div>
      <OAuthButtons />
      <SignInForm
        onForgotPassword={onForgotPassword}
        onVerificationRequired={onVerificationRequired}
      />
    </section>
  );
}
