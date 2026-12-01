"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle, Mail, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/modules/i18n";
import { resendVerificationApi } from "../api/auth-api";
import { forgotPasswordSchema, type ForgotPasswordInput } from "../schemas/auth";

interface VerifyPendingStateProps {
  initialEmail?: string;
  onBackToSignIn: () => void;
}

export function VerifyPendingState({
  initialEmail = "",
  onBackToSignIn,
}: VerifyPendingStateProps) {
  const { t } = useTranslation();
  const [resent, setResent] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: initialEmail },
    mode: "onTouched",
  });

  useEffect(() => {
    if (initialEmail) {
      setValue("email", initialEmail);
    }
  }, [initialEmail, setValue]);

  const currentEmail = watch("email");

  const onSubmit = async (data: ForgotPasswordInput) => {
    try {
      await resendVerificationApi(data.email);
      setResent(true);
      toast.success(t("auth.verificationEmailResent"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("auth.resendVerificationFailed"));
    }
  };

  return (
    <section id="state-verify-pending" className="state-verify-pending auth-state block">
      <div className="mb-6">
        <div className="w-10 h-10 rounded-lg bg-[#f59e0b]/15 text-[#f59e0b] flex items-center justify-center mb-3">
          <MailCheck className="w-5 h-5" />
        </div>
        <h1 id="verify-pending-heading" className="text-xl sm:text-2xl font-bold font-heading text-text dark:text-[#fbfaf8] text-[#0f172a] tracking-tight">
          {t("auth.verifyEmailTitle")}
        </h1>
        <p className="text-xs sm:text-sm text-text-muted dark:text-[#c2b9ac] text-[#64748b] mt-1.5 leading-relaxed">
          {currentEmail
            ? t("auth.verifyEmailSubtitleWithAddress", { email: currentEmail })
            : t("auth.verifyEmailSubtitle")}
        </p>
      </div>

      <form
        id="verify-pending-form"
        method="POST"
        aria-labelledby="verify-pending-heading"
        className="space-y-4"
        onSubmit={handleSubmit(onSubmit)}
      >
        <div>
          <label htmlFor="verify-pending-email" className="block text-xs font-semibold text-text dark:text-[#fbfaf8] text-[#0f172a] mb-1.5">
            {t("auth.emailLabel")}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-dim dark:text-[#9e9485] text-[#64748b]">
              <Mail className="w-4 h-4" />
            </div>
            <input
              type="email"
              id="verify-pending-email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={isSubmitting}
              placeholder="alex.rivers@example.com"
              {...register("email")}
              aria-invalid={errors.email ? "true" : "false"}
              aria-describedby={errors.email ? "verify-pending-email-error" : undefined}
              className={`w-full pl-9 pr-3 py-2 rounded-lg border bg-surface-subtle dark:bg-[#231f1a] bg-[#f1f5f9] text-text dark:text-[#fbfaf8] text-[#0f172a] placeholder:text-text-dim dark:placeholder:text-[#9e9485] placeholder:text-[#94a3b8] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#f59e0b] focus:border-transparent transition disabled:opacity-60 ${
                errors.email
                  ? "border-destructive dark:border-[#fb7185] border-[#ef4444]"
                  : "border-border dark:border-[#2e2823] border-[#e2e8f0]"
              }`}
            />
          </div>
          {errors.email?.message && (
            <p id="verify-pending-email-error" className="mt-1 text-xs text-destructive dark:text-[#fb7185] text-[#ef4444]">
              {errors.email.message}
            </p>
          )}
        </div>

        <Button
          id="resend-verification-btn"
          type="submit"
          disabled={isSubmitting}
          isLoading={isSubmitting}
          className="auth-submit-btn-bold w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#1c1a17] font-semibold text-xs sm:text-sm shadow-md hover:brightness-105"
        >
          <span>{t("auth.resendVerificationBtn")}</span>
        </Button>
      </form>

      {resent && (
        <div
          id="verify-resent-alert"
          role="status"
          className="mt-4 p-3 rounded-lg border border-[#34d399]/40 bg-[#10b981]/15 text-text dark:text-[#fbfaf8] text-[#0f172a] text-xs flex items-center gap-2.5"
        >
          <CheckCircle className="w-4 h-4 text-[#34d399] flex-shrink-0" />
          <span>{t("auth.verificationEmailResent")}</span>
        </div>
      )}

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={onBackToSignIn}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-text-muted dark:text-[#c2b9ac] text-[#64748b] hover:text-text dark:hover:text-[#fbfaf8] hover:text-[#0f172a] transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t("auth.backToSignIn")}</span>
        </button>
      </div>
    </section>
  );
}
