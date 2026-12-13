import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function BrandMark({ className, size = "md" }: BrandMarkProps) {
  const sizeClasses = {
    sm: "h-7 w-7 rounded-md",
    md: "h-8 w-8 rounded-lg",
    lg: "h-10 w-10 rounded-xl",
  }[size];

  return (
    <div
      className={cn(
        "inline-flex items-center justify-center bg-primary text-primary-foreground shadow-sm",
        sizeClasses,
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 12v0" />
        <path d="M8 8v8" />
        <path d="M12 5v14" />
        <path d="M16 9v6" />
        <path d="M20 12v0" />
      </svg>
    </div>
  );
}
