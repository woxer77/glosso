"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AuthCard, AuthPageShell } from "@/modules/auth";

function ResetPasswordPageContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  return <AuthCard initialMode="reset-password" resetToken={token} />;
}

export default function ResetPasswordPage() {
  return (
    <AuthPageShell>
      <Suspense fallback={<AuthCard initialMode="reset-password" />}>
        <ResetPasswordPageContent />
      </Suspense>
    </AuthPageShell>
  );
}
