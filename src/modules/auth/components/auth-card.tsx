"use client";

import { useState } from "react";
import Link from "next/link";
import { Headphones } from "lucide-react";
import { useTranslation } from "@/modules/i18n";
import { SignInState } from "./sign-in-state";
import { SignUpState } from "./sign-up-state";
import { ForgotState } from "./forgot-state";

type AuthMode = "sign-in" | "sign-up" | "forgot";

interface AuthCardProps {
  initialMode?: AuthMode;
}

export function AuthCard({ initialMode = "sign-in" }: AuthCardProps) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<AuthMode>(initialMode);

  return (
    <main className="w-full max-w-[460px] mx-auto my-auto z-10 transition-all duration-200">
      <div className="bg-surface dark:bg-[#1c1a17] bg-white border border-border dark:border-[#2e2823] border-[#e2e8f0] rounded-xl shadow-xl p-6 sm:p-8 relative transition-all duration-200">
        <header className="flex items-center justify-between pb-6 mb-6 border-b border-border dark:border-[#2e2823] border-[#e2e8f0]">
          <Link href="/auth" className="flex items-center gap-2.5 cursor-pointer" title={t("common.glossoHome")}>
            <div className="w-9 h-9 rounded-lg bg-[#f59e0b] bg-brand flex items-center justify-center text-[#1c1a17] text-brand-fg shadow-sm">
              <Headphones className="w-5 h-5" />
            </div>
            <span className="font-heading font-extrabold text-lg sm:text-xl tracking-tight text-text dark:text-[#fbfaf8] text-[#0f172a]">
              GLOSSO
            </span>
          </Link>

          <div>
            <button
              type="button"
              id="header-switch-mode-btn"
              onClick={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}
              className="header-switch-mode-btn text-xs sm:text-sm font-semibold text-[#f59e0b] hover:text-[#d97706] px-2.5 py-1.5 rounded-lg hover:bg-surface-subtle dark:hover:bg-[#231f1a] hover:bg-[#f1f5f9] transition-colors cursor-pointer"
            >
              {mode === "sign-in" ? t("auth.createAccount") : t("auth.signInShort")}
            </button>
          </div>
        </header>

        {mode === "sign-in" && <SignInState onForgotPassword={() => setMode("forgot")} />}
        {mode === "sign-up" && <SignUpState />}
        {mode === "forgot" && <ForgotState onBackToSignIn={() => setMode("sign-in")} />}
      </div>
    </main>
  );
}
