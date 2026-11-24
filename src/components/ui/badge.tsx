import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "brand"
  | "weak"
  | "medium"
  | "strong";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dotColor?: string;
}

const badgeVariantStyles: Record<BadgeVariant, string> = {
  default: "bg-surface-subtle border-border text-text",
  brand: "bg-brand/15 text-brand border-brand/30",
  weak: "bg-status-weak/15 text-status-weak border-status-weak/30",
  medium: "bg-status-medium/15 text-status-medium border-status-medium/30",
  strong: "bg-status-strong/15 text-status-strong border-status-strong/30",
};

export function badgeVariants({
  variant = "default",
  className,
}: {
  variant?: BadgeVariant;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors select-none",
    badgeVariantStyles[variant],
    className
  );
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      children,
      className,
      variant = "default",
      dotColor,
      ...props
    },
    ref
  ) => {
    return (
      <span
        ref={ref}
        className={badgeVariants({ variant, className })}
        {...props}
      >
        {dotColor && (
          <span
            className={cn("w-1.5 h-1.5 rounded-full shrink-0", dotColor)}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = "Badge";
