import { cn } from "@/lib/utils";

interface IconProps extends React.ComponentProps<"svg"> {}

export function GripDotsHorizontal({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 6"
      fill="currentColor"
      className={cn("w-6 h-1.5 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <circle cx="4" cy="3" r="1.5" />
      <circle cx="12" cy="3" r="1.5" />
      <circle cx="20" cy="3" r="1.5" />
    </svg>
  );
}
