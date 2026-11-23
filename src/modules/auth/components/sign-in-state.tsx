"use client";

import { OAuthButtons } from "./oauth-buttons";
import { SignInForm } from "./sign-in-form";

interface SignInStateProps {
  onForgotPassword: () => void;
}

export function SignInState({ onForgotPassword }: SignInStateProps) {
  return (
    <section id="state-signin" className="state-signin auth-state block">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold font-heading text-text dark:text-[#fbfaf8] text-[#0f172a] tracking-tight">
          Welcome back
        </h1>
        <p className="text-xs sm:text-sm text-text-muted dark:text-[#c2b9ac] text-[#64748b] mt-1.5 leading-relaxed">
          Pick up right where you left off in your video lessons.
        </p>
      </div>
      <OAuthButtons />
      <SignInForm onForgotPassword={onForgotPassword} />
    </section>
  );
}
