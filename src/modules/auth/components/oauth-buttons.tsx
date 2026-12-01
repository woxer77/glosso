"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/modules/i18n";
import { GitHubIcon } from "@/ui/icons/github-icon";
import { GoogleIcon } from "@/ui/icons/google-icon";
import type { OAuthProviderName } from "../types/auth";

interface OAuthButtonsProps {
  disabled?: boolean;
}

export function OAuthButtons({ disabled = false }: OAuthButtonsProps) {
  const { t } = useTranslation();
  const [loadingProvider, setLoadingProvider] = useState<OAuthProviderName | null>(null);

  const handleOAuth = (provider: OAuthProviderName) => {
    setLoadingProvider(provider);
    window.location.assign(`/api/auth/oauth/${provider}`);
  };

  const isDisabled = disabled || loadingProvider !== null;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 mb-5">
        <Button
          id="oauth-google-btn"
          type="button"
          variant="secondary"
          disabled={isDisabled}
          isLoading={loadingProvider === "google"}
          onClick={() => handleOAuth("google")}
          leftIcon={<GoogleIcon />}
          className="w-full"
        >
          <span>Google</span>
        </Button>

        <Button
          id="oauth-github-btn"
          type="button"
          variant="secondary"
          disabled={isDisabled}
          isLoading={loadingProvider === "github"}
          onClick={() => handleOAuth("github")}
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
