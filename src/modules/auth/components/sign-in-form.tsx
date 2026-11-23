'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { signInApi } from '../api/auth-api';

interface SignInFormProps {
  onForgotPassword: () => void;
}

export function SignInForm({ onForgotPassword }: SignInFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await signInApi({ email, password });
      toast.success('Signed in successfully!');
      // Session cookie is set via HTTP-only header, redirect to primary workspace
      router.push('/dashboard');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form id="signin-form" className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <label
          htmlFor="signin-email"
          className="block text-xs font-semibold text-text dark:text-[#fbfaf8] text-[#0f172a] mb-1.5"
        >
          Email address
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-dim dark:text-[#9e9485] text-[#64748b]">
            <Mail className="w-4 h-4" />
          </div>
          <input
            type="email"
            id="signin-email"
            required
            autoComplete="email"
            value={email}
            disabled={isSubmitting}
            onChange={e => setEmail(e.target.value)}
            placeholder="alex.rivers@example.com"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-border dark:border-[#2e2823] border-[#e2e8f0] bg-surface-subtle dark:bg-[#231f1a] bg-[#f1f5f9] text-text dark:text-[#fbfaf8] text-[#0f172a] placeholder:text-text-dim dark:placeholder:text-[#9e9485] placeholder:text-[#94a3b8] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#f59e0b] focus:border-transparent transition disabled:opacity-60"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="signin-password"
            className="text-xs font-semibold text-text dark:text-[#fbfaf8] text-[#0f172a]"
          >
            Password
          </label>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onForgotPassword}
            className="text-xs font-medium text-[#f59e0b] hover:text-[#d97706] hover:underline transition cursor-pointer"
          >
            Forgot password?
          </button>
        </div>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-dim dark:text-[#9e9485] text-[#64748b]">
            <Lock className="w-4 h-4" />
          </div>
          <input
            type={showPassword ? 'text' : 'password'}
            id="signin-password"
            required
            autoComplete="current-password"
            value={password}
            disabled={isSubmitting}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••••••"
            className="w-full pl-9 pr-10 py-2 rounded-lg border border-border dark:border-[#2e2823] border-[#e2e8f0] bg-surface-subtle dark:bg-[#231f1a] bg-[#f1f5f9] text-text dark:text-[#fbfaf8] text-[#0f172a] placeholder:text-text-dim dark:placeholder:text-[#9e9485] placeholder:text-[#94a3b8] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#f59e0b] focus:border-transparent transition disabled:opacity-60"
          />
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-dim dark:text-[#9e9485] text-[#64748b] hover:text-text dark:hover:text-[#fbfaf8] hover:text-[#0f172a] transition cursor-pointer"
            title={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="auth-submit-btn-bold w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#1c1a17] font-semibold text-xs sm:text-sm shadow-md transition-all duration-150 cursor-pointer active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed hover:brightness-105"
      >
        {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>Sign In</span>
      </button>
    </form>
  );
}
