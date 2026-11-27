"use client";

import { useTheme } from "next-themes";
import { Toaster } from "sonner";

export function AppToaster() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "light" ? "light" : "dark";

  return (
    <Toaster
      position="bottom-right"
      theme={theme}
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "!bg-surface !text-text !border !border-border shadow-xl rounded-xl font-body",
          title: "!text-text font-medium text-xs sm:text-sm",
          description: "!text-text-muted text-xs",
          closeButton:
            "!bg-surface-subtle !text-text-muted !border-border hover:!text-text hover:!bg-surface-hover",
          success: "!border-status-strong/35 [&_[data-icon]]:!text-status-strong",
          error: "!border-status-weak/35 [&_[data-icon]]:!text-status-weak",
          info: "!border-brand/35 [&_[data-icon]]:!text-brand",
        },
      }}
    />
  );
}
