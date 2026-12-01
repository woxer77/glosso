"use client";

import { useTranslation } from "@/modules/i18n";
import { OAuthButtons } from "./oauth-buttons";
import { SignUpForm } from "./sign-up-form";

interface SignUpStateProps {
  onVerificationPending?: (email: string) => void;
}

export function SignUpState({ onVerificationPending }: SignUpStateProps = {}) {
  const { t } = useTranslation();

  return (
    <section id="state-signup" className="state-signup auth-state block">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold font-heading text-text dark:text-[#fbfaf8] text-[#0f172a] tracking-tight">
          {t("auth.createAccountTitle")}
        </h1>
        <p className="text-xs sm:text-sm text-text-muted dark:text-[#c2b9ac] text-[#64748b] mt-1.5 leading-relaxed">
          {t("auth.signUpSubtitle")}
        </p>
      </div>
      <OAuthButtons />
      <SignUpForm onVerificationPending={onVerificationPending} />
    </section>
  );
}
