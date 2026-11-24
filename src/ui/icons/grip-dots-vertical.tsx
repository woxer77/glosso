import { cn } from "@/lib/utils";

interface IconProps extends React.ComponentProps<"svg"> {}

export function GripDotsVertical({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 6 24"
      fill="currentColor"
      className={cn("w-1.5 h-6 shrink-0", className)}
      aria-hidden="true"
      {...props}
    >
      <circle cx="3" cy="4" r="1.5" />
      <circle cx="3" cy="12" r="1.5" />
      <circle cx="3" cy="20" r="1.5" />
    </svg>
  );
}
