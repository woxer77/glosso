import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  leftIcon?: React.ReactNode;
  rightAction?: React.ReactNode;
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      containerClassName,
      type = "text",
      error,
      leftIcon,
      rightAction,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <div className={cn("w-full flex flex-col", containerClassName)}>
        <div className="relative flex items-center w-full">
          {leftIcon && (
            <div
              className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-text-dim shrink-0 flex items-center"
              aria-hidden="true"
            >
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            type={type}
            disabled={disabled}
            className={cn(
              "w-full h-10 rounded-lg border bg-bg text-text text-xs sm:text-sm placeholder:text-text-dim",
              "focus:outline-none transition-all shadow-inner font-sans",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              leftIcon ? "pl-11" : "pl-3.5",
              rightAction ? "pr-11" : "pr-3.5",
              error
                ? "border-status-weak focus:border-status-weak focus:ring-1 focus:ring-status-weak"
                : "border-border focus:border-brand focus:ring-1 focus:ring-brand/40",
              className
            )}
            {...props}
          />
          {rightAction && (
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center">
              {rightAction}
            </div>
          )}
        </div>
        {error && (
          <p className="mt-1.5 text-xs text-status-weak font-medium" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
