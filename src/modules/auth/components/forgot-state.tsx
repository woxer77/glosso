"use client";

import { useTranslation } from "@/modules/i18n";
import { ForgotPasswordForm } from "./forgot-password-form";

interface ForgotStateProps {
  onBackToSignIn: () => void;
}

export function ForgotState({ onBackToSignIn }: ForgotStateProps) {
  const { t } = useTranslation();

  return (
    <section id="state-forgot" className="state-forgot auth-state block">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold font-heading text-text dark:text-[#fbfaf8] text-[#0f172a] tracking-tight">
          {t("auth.resetPassword")}
        </h1>
        <p className="text-xs sm:text-sm text-text-muted dark:text-[#c2b9ac] text-[#64748b] mt-1.5 leading-relaxed">
          {t("auth.forgotSubtitle")}
        </p>
      </div>
      <ForgotPasswordForm onBackToSignIn={onBackToSignIn} />
    </section>
  );
}
