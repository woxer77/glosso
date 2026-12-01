"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AuthCard, AuthPageShell, type AuthMode } from "@/modules/auth";

function resolveAuthMode(rawState: string | null): AuthMode {
  if (rawState === "sign-up") return "sign-up";
  if (rawState === "forgot") return "forgot";
  if (rawState === "verify-pending") return "verify-pending";
  if (rawState === "reset-password") return "reset-password";
  return "sign-in";
}

function AuthPageContent() {
  const searchParams = useSearchParams();
  const initialMode = resolveAuthMode(searchParams.get("state"));
  const initialEmail = searchParams.get("email") ?? "";
  const resetToken = searchParams.get("token") ?? "";
  const verifyError = searchParams.get("verifyError");
  const oauthError = searchParams.get("oauthError");

  return (
    <AuthCard
      initialMode={initialMode}
      initialEmail={initialEmail}
      resetToken={resetToken}
      verifyError={verifyError}
      oauthError={oauthError}
    />
  );
}

export default function AuthPage() {
  return (
    <AuthPageShell>
      <Suspense fallback={<AuthCard />}>
        <AuthPageContent />
      </Suspense>
    </AuthPageShell>
  );
}
