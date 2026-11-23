"use client";

import { toast } from "sonner";
import { GoogleIcon } from "@/ui/icons/google-icon";
import { GitHubIcon } from "@/ui/icons/github-icon";

interface OAuthButtonsProps {
  disabled?: boolean;
}

export function OAuthButtons({ disabled = false }: OAuthButtonsProps) {
  // External OAuth providers will be connected in future iterations
  const handleOAuth = (provider: "Google" | "GitHub") => {
    toast.info(`${provider} authentication is coming soon`);
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-3 mb-5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleOAuth("Google")}
          className="flex items-center justify-center gap-2.5 px-3 py-2.5 rounded-lg border border-border dark:border-[#2e2823] border-[#e2e8f0] bg-surface-subtle dark:bg-[#231f1a] bg-[#f1f5f9] hover:bg-surface-hover dark:hover:bg-[#26221d] hover:bg-[#e2e8f0] text-text dark:text-[#fbfaf8] text-[#0f172a] text-xs sm:text-sm font-medium transition cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <GoogleIcon />
          <span>Google</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => handleOAuth("GitHub")}
          className="flex items-center justify-center gap-2.5 px-3 py-2.5 rounded-lg border border-border dark:border-[#2e2823] border-[#e2e8f0] bg-surface-subtle dark:bg-[#231f1a] bg-[#f1f5f9] hover:bg-surface-hover dark:hover:bg-[#26221d] hover:bg-[#e2e8f0] text-text dark:text-[#fbfaf8] text-[#0f172a] text-xs sm:text-sm font-medium transition cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <GitHubIcon />
          <span>GitHub</span>
        </button>
      </div>

      <div className="relative flex items-center justify-center my-5">
        <div className="w-full border-t border-border dark:border-[#2e2823] border-[#e2e8f0]" />
        <span className="absolute bg-surface dark:bg-[#1c1a17] bg-white px-3 text-[11px] font-medium uppercase tracking-wider text-text-dim dark:text-[#9e9485] text-[#64748b]">
          or continue with
        </span>
      </div>
    </>
  );
}
