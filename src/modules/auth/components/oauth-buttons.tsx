"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/modules/i18n";
import { GoogleIcon } from "@/ui/icons/google-icon";
import { GitHubIcon } from "@/ui/icons/github-icon";

interface OAuthButtonsProps {
  disabled?: boolean;
}

export function OAuthButtons({ disabled = false }: OAuthButtonsProps) {
  const { t } = useTranslation();
  // External OAuth providers will be connected in future iterations
  const handleOAuth = (provider: "Google" | "GitHub") => {
    toast.info(t("auth.oauthComingSoon", { provider }));
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-3 mb-5">
        <Button
          type="button"
          variant="secondary"
          disabled={disabled}
          onClick={() => handleOAuth("Google")}
          leftIcon={<GoogleIcon />}
          className="w-full"
        >
          <span>Google</span>
        </Button>

        <Button
          type="button"
          variant="secondary"
          disabled={disabled}
          onClick={() => handleOAuth("GitHub")}
          leftIcon={<GitHubIcon />}
          className="w-full"
        >
          <span>GitHub</span>
        </Button>
      </div>

      <div className="relative flex items-center justify-center my-5">
        <div className="w-full border-t border-border dark:border-[#2e2823] border-[#e2e8f0]" />
        <span className="absolute bg-surface dark:bg-[#1c1a17] bg-white px-3 text-[11px] font-medium uppercase tracking-wider text-text-dim dark:text-[#9e9485] text-[#64748b]">
          {t("auth.orContinueWith")}
        </span>
      </div>
    </>
  );
}
