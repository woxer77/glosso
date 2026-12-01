"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/modules/i18n";
import { resetPasswordApi } from "../api/auth-api";
import { authInputSchema } from "../schemas/auth";
import { PasswordStrength } from "./password-strength";

const resetFormSchema = z.object({
  password: authInputSchema.shape.password,
});

type ResetFormValues = z.infer<typeof resetFormSchema>;

interface ResetPasswordStateProps {
  token: string;
  onBackToSignIn: () => void;
}

export function ResetPasswordState({ token, onBackToSignIn }: ResetPasswordStateProps) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetFormSchema),
    defaultValues: { password: "" },
    mode: "onChange",
  });

  const password = watch("password", "");

  const onSubmit = async (data: ResetFormValues) => {
    try {
      await resetPasswordApi({ token, password: data.password });
      toast.success(t("auth.passwordResetSuccess"));
      onBackToSignIn();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("auth.resetPasswordFailed"));
    }
  };

  return (
    <section id="state-reset-password" className="state-reset-password auth-state block">
      <div className="mb-6">
        <h1 id="reset-password-heading" className="text-xl sm:text-2xl font-bold font-heading text-text dark:text-[#fbfaf8] text-[#0f172a] tracking-tight">
          {t("auth.resetPasswordTitle")}
        </h1>
        <p className="text-xs sm:text-sm text-text-muted dark:text-[#c2b9ac] text-[#64748b] mt-1.5 leading-relaxed">
          {t("auth.resetPasswordSubtitle")}
        </p>
      </div>

      {!token ? (
        <div
          id="reset-password-invalid-alert"
          role="alert"
          className="p-3 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive dark:text-[#fb7185] text-xs flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{t("auth.invalidResetLink")}</span>
        </div>
      ) : (
        <form
          id="reset-password-form"
          method="POST"
          aria-labelledby="reset-password-heading"
          className="space-y-4"
          onSubmit={handleSubmit(onSubmit)}
        >
          <div>
            <label htmlFor="reset-password-input" className="block text-xs font-semibold text-text dark:text-[#fbfaf8] text-[#0f172a] mb-1.5">
              {t("auth.newPasswordLabel")}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-dim dark:text-[#9e9485] text-[#64748b]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                id="reset-password-input"
                autoComplete="new-password"
                disabled={isSubmitting}
                placeholder={t("auth.passwordPlaceholderNew")}
                {...register("password")}
                aria-invalid={errors.password ? "true" : "false"}
                aria-describedby={errors.password ? "reset-password-error" : undefined}
                className={`w-full pl-9 pr-10 py-2 rounded-lg border bg-surface-subtle dark:bg-[#231f1a] bg-[#f1f5f9] text-text dark:text-[#fbfaf8] text-[#0f172a] placeholder:text-text-dim dark:placeholder:text-[#9e9485] placeholder:text-[#94a3b8] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#f59e0b] focus:border-transparent transition disabled:opacity-60 ${
                  errors.password
                    ? "border-destructive dark:border-[#fb7185] border-[#ef4444]"
                    : "border-border dark:border-[#2e2823] border-[#e2e8f0]"
                }`}
              />
              <button
                type="button"
                disabled={isSubmitting}
                aria-pressed={showPassword}
                aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-dim dark:text-[#9e9485] text-[#64748b] hover:text-text dark:hover:text-[#fbfaf8] hover:text-[#0f172a] transition cursor-pointer"
                title={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password?.message && (
              <p id="reset-password-error" className="mt-1 text-xs text-destructive dark:text-[#fb7185] text-[#ef4444]">
                {errors.password.message}
              </p>
            )}
            <PasswordStrength password={password} />
          </div>

          <Button
            id="reset-password-submit-btn"
            type="submit"
            disabled={isSubmitting}
            isLoading={isSubmitting}
            className="auth-submit-btn-bold w-full mt-2 py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#1c1a17] font-semibold text-xs sm:text-sm shadow-md hover:brightness-105"
          >
            <span>{t("auth.setNewPasswordBtn")}</span>
          </Button>
        </form>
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
