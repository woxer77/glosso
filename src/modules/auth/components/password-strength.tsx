"use client";

import { HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { calculatePasswordStrength } from "../lib/password-strength";
import {
  PASSWORD_SEGMENT_COLORS,
  PASSWORD_TEXT_COLORS,
  PASSWORD_REQUIREMENTS_CONFIG,
} from "../constants/password-strength";

interface PasswordStrengthProps {
  password: string;
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  const { score, label, status, requirements } = calculatePasswordStrength(password);

  return (
    <div className="mt-2.5 space-y-1.5">
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((index) => (
          <div
            key={index}
            id={`meter-${index}`}
            className={cn(
              "h-1 rounded-full transition-colors duration-200",
              index <= score
                ? PASSWORD_SEGMENT_COLORS[status as keyof typeof PASSWORD_SEGMENT_COLORS]
                : "bg-border dark:bg-[#2e2823] bg-[#e2e8f0]"
            )}
          />
        ))}
      </div>

      <div className="flex items-center justify-between text-[11px]">
        <span
          id="password-strength-label"
          className={cn(
            "font-medium transition-colors",
            status !== "idle"
              ? PASSWORD_TEXT_COLORS[status as keyof typeof PASSWORD_TEXT_COLORS]
              : "invisible"
          )}
        >
          {label}
        </span>

        <div className="relative group/tooltip">
          <button
            type="button"
            className="text-text-dim text-muted-foreground hover:text-brand hover:text-primary flex items-center gap-1 cursor-pointer transition-colors"
            aria-label="Password requirements"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Requirements</span>
          </button>

          <div className="absolute bottom-full right-0 mb-2 w-56 p-2.5 rounded-lg bg-surface dark:bg-[#1c1a17] bg-white border border-border dark:border-[#2e2823] border-[#e2e8f0] shadow-xl text-left hidden group-hover/tooltip:block z-20 pointer-events-none transition-all">
            <p className="text-[11px] font-semibold text-text dark:text-[#fbfaf8] text-[#0f172a] mb-1.5">Password requirements:</p>
            <ul className="text-[10px] text-text-muted dark:text-[#c2b9ac] text-[#64748b] space-y-1">
              {PASSWORD_REQUIREMENTS_CONFIG.map((item) => {
                const isMet = requirements[item.key];
                return (
                  <li key={item.id} className={cn("flex items-center gap-1.5", isMet && "text-[#34d399]")}>
                    <span className={cn("w-1.5 h-1.5 rounded-full", isMet ? "bg-[#34d399]" : "bg-text-dim dark:bg-[#9e9485] bg-[#94a3b8]")} />
                    <span>{item.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
