'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/modules/i18n';
import { AuthRequestError, signInApi } from '../api/auth-api';
import { signInSchema, type SignInInput } from '../schemas/auth';

interface SignInFormProps {
  onForgotPassword: () => void;
  onVerificationRequired?: (email: string) => void;
}

export function SignInForm({
  onForgotPassword,
  onVerificationRequired,
}: SignInFormProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
    },
    mode: 'onTouched',
  });

  const onSubmit = async (data: SignInInput) => {
    try {
      await signInApi(data);
      toast.success(t('auth.signedInSuccess'));
      router.push('/dashboard');
    } catch (error) {
      if (error instanceof AuthRequestError && error.code === 'EMAIL_NOT_VERIFIED') {
        toast.info(t('auth.emailNotVerifiedInfo'));
        onVerificationRequired?.(data.email);
        return;
      }
      toast.error(error instanceof Error ? error.message : t('common.networkError'));
    }
  };

  return (
    <form id="signin-form" className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
      <div>
        <label
          htmlFor="signin-email"
          className="block text-xs font-semibold text-text dark:text-[#fbfaf8] text-[#0f172a] mb-1.5"
        >
          {t('auth.emailLabel')}
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-dim dark:text-[#9e9485] text-[#64748b]">
            <Mail className="w-4 h-4" />
          </div>
          <input
            type="email"
            id="signin-email"
            autoComplete="email"
            disabled={isSubmitting}
            placeholder="alex.rivers@example.com"
            {...register('email')}
            aria-invalid={errors.email ? 'true' : 'false'}
            className={`w-full pl-9 pr-3 py-2 rounded-lg border bg-surface-subtle dark:bg-[#231f1a] bg-[#f1f5f9] text-text dark:text-[#fbfaf8] text-[#0f172a] placeholder:text-text-dim dark:placeholder:text-[#9e9485] placeholder:text-[#94a3b8] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#f59e0b] focus:border-transparent transition disabled:opacity-60 ${
              errors.email
                ? 'border-destructive dark:border-[#fb7185] border-[#ef4444]'
                : 'border-border dark:border-[#2e2823] border-[#e2e8f0]'
            }`}
          />
        </div>
        {errors.email?.message && (
          <p className="mt-1 text-xs text-destructive dark:text-[#fb7185] text-[#ef4444]">
            {errors.email.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="signin-password"
          className="block text-xs font-semibold text-text dark:text-[#fbfaf8] text-[#0f172a] mb-1.5"
        >
          {t('auth.passwordLabel')}
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-dim dark:text-[#9e9485] text-[#64748b]">
            <Lock className="w-4 h-4" />
          </div>
          <input
            type={showPassword ? 'text' : 'password'}
            id="signin-password"
            autoComplete="current-password"
            disabled={isSubmitting}
            placeholder="••••••••••••"
            {...register('password')}
            aria-invalid={errors.password ? 'true' : 'false'}
            className={`w-full pl-9 pr-10 py-2 rounded-lg border bg-surface-subtle dark:bg-[#231f1a] bg-[#f1f5f9] text-text dark:text-[#fbfaf8] text-[#0f172a] placeholder:text-text-dim dark:placeholder:text-[#9e9485] placeholder:text-[#94a3b8] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#f59e0b] focus:border-transparent transition disabled:opacity-60 ${
              errors.password
                ? 'border-destructive dark:border-[#fb7185] border-[#ef4444]'
                : 'border-border dark:border-[#2e2823] border-[#e2e8f0]'
            }`}
          />
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-dim dark:text-[#9e9485] text-[#64748b] hover:text-text dark:hover:text-[#fbfaf8] hover:text-[#0f172a] transition cursor-pointer"
            title={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {errors.password?.message && (
          <p className="mt-1 text-xs text-destructive dark:text-[#fb7185] text-[#ef4444]">
            {errors.password.message}
          </p>
        )}
        <div className="flex justify-end mt-2">
          <button
            type="button"
            id="signin-forgot-password-btn"
            disabled={isSubmitting}
            onClick={onForgotPassword}
            className="text-xs text-text-muted hover:text-brand transition-colors cursor-pointer"
          >
            {t('auth.forgotPassword')}
          </button>
        </div>
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        isLoading={isSubmitting}
        className="auth-submit-btn-bold w-full mt-2 py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#1c1a17] font-semibold text-xs sm:text-sm shadow-md hover:brightness-105"
      >
        <span>{t('auth.signIn')}</span>
      </Button>
    </form>
  );
}
