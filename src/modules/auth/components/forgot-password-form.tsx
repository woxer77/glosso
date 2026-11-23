"use client";

import { useState } from "react";
import { Mail, ArrowLeft, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ForgotPasswordFormProps {
  onBackToSignIn: () => void;
}

export function ForgotPasswordForm({ onBackToSignIn }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Mock asynchronous dispatch of recovery token before SMTP service integration
    await new Promise((resolve) => setTimeout(resolve, 600));

    setIsSubmitting(false);
    setIsSent(true);
    toast.success("Recovery link sent to your email!");
  };

  return (
    <div>
      <form id="forgot-form" className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="forgot-email" className="block text-xs font-semibold text-text dark:text-[#fbfaf8] text-[#0f172a] mb-1.5">
            Email address
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-dim dark:text-[#9e9485] text-[#64748b]">
              <Mail className="w-4 h-4" />
            </div>
            <input
              type="email"
              id="forgot-email"
              required
              autoComplete="email"
              value={email}
              disabled={isSubmitting}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex.rivers@example.com"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-border dark:border-[#2e2823] border-[#e2e8f0] bg-surface-subtle dark:bg-[#231f1a] bg-[#f1f5f9] text-text dark:text-[#fbfaf8] text-[#0f172a] placeholder:text-text-dim dark:placeholder:text-[#9e9485] placeholder:text-[#94a3b8] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#f59e0b] focus:border-transparent transition disabled:opacity-60"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="auth-submit-btn-bold w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#1c1a17] font-semibold text-xs sm:text-sm shadow-md transition-all duration-150 cursor-pointer active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed hover:brightness-105"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Send Reset Link</span>
        </button>
      </form>

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={onBackToSignIn}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-text-muted dark:text-[#c2b9ac] text-[#64748b] hover:text-text dark:hover:text-[#fbfaf8] hover:text-[#0f172a] transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </button>
      </div>

      {isSent && (
        <div
          id="auth-alert"
          className="auth-alert mt-4 p-3 rounded-lg border border-[#34d399]/40 bg-[#10b981]/15 text-text dark:text-[#fbfaf8] text-[#0f172a] text-xs flex items-center gap-2.5"
        >
          <CheckCircle className="w-4 h-4 text-[#34d399] flex-shrink-0" />
          <span id="auth-alert-text" className="auth-alert-text">
            Recovery link sent to your email!
          </span>
        </div>
      )}
    </div>
  );
}
