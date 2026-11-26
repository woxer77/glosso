"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, ArrowLeft, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/modules/i18n";
import { forgotPasswordSchema, type ForgotPasswordInput } from "../schemas/auth";

interface ForgotPasswordFormProps {
  onBackToSignIn: () => void;
}

export function ForgotPasswordForm({ onBackToSignIn }: ForgotPasswordFormProps) {
  const { t } = useTranslation();
  const [isSent, setIsSent] = useState(false);
  const isMountedRef = useRef(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
    mode: "onTouched",
  });

  const onSubmit = async (_data: ForgotPasswordInput) => {
    // Mock asynchronous dispatch of recovery token before SMTP service integration
    await new Promise<void>((resolve) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(resolve, 600);
    });

    if (!isMountedRef.current) return;
    setIsSent(true);
    toast.success(t("auth.recoveryLinkSent"));
  };

  return (
    <div>
      <form id="forgot-form" className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <div>
          <label htmlFor="forgot-email" className="block text-xs font-semibold text-text dark:text-[#fbfaf8] text-[#0f172a] mb-1.5">
            {t("auth.emailLabel")}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-dim dark:text-[#9e9485] text-[#64748b]">
              <Mail className="w-4 h-4" />
            </div>
            <input
              type="email"
              id="forgot-email"
              autoComplete="email"
              disabled={isSubmitting}
              placeholder="alex.rivers@example.com"
              {...register("email")}
              aria-invalid={errors.email ? "true" : "false"}
              className={`w-full pl-9 pr-3 py-2 rounded-lg border bg-surface-subtle dark:bg-[#231f1a] bg-[#f1f5f9] text-text dark:text-[#fbfaf8] text-[#0f172a] placeholder:text-text-dim dark:placeholder:text-[#9e9485] placeholder:text-[#94a3b8] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#f59e0b] focus:border-transparent transition disabled:opacity-60 ${
                errors.email
                  ? "border-destructive dark:border-[#fb7185] border-[#ef4444]"
                  : "border-border dark:border-[#2e2823] border-[#e2e8f0]"
              }`}
            />
          </div>
          {errors.email?.message && (
            <p className="mt-1 text-xs text-destructive dark:text-[#fb7185] text-[#ef4444]">
              {errors.email.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          isLoading={isSubmitting}
          className="auth-submit-btn-bold w-full mt-2 py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#1c1a17] font-semibold text-xs sm:text-sm shadow-md hover:brightness-105"
        >
          <span>{t("auth.sendResetLink")}</span>
        </Button>
      </form>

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

      {isSent && (
        <div
          id="auth-alert"
          className="auth-alert mt-4 p-3 rounded-lg border border-[#34d399]/40 bg-[#10b981]/15 text-text dark:text-[#fbfaf8] text-[#0f172a] text-xs flex items-center gap-2.5"
        >
          <CheckCircle className="w-4 h-4 text-[#34d399] flex-shrink-0" />
          <span id="auth-alert-text" className="auth-alert-text">
            {t("auth.recoveryLinkSent")}
          </span>
        </div>
      )}
    </div>
  );
}
