import { SYSTEM_NAME, UNIVERSITY } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-10 shrink-0", className)}>
      <rect width="64" height="64" rx="14" className="fill-primary" />
      <path d="M32 13 9 25l23 12 17-8.9V42h4V25L32 13Z" className="fill-primary-foreground" />
      <path
        d="M18 34.5V43c0 3.6 6.3 7 14 7s14-3.4 14-7v-8.5L32 42 18 34.5Z"
        className="fill-primary-foreground/60"
      />
    </svg>
  );
}

export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <BrandMark />
      <div className="min-w-0 leading-tight">
        <p className="truncate text-xs font-semibold uppercase tracking-wider opacity-70">
          {UNIVERSITY}
        </p>
        <p className="truncate text-sm font-semibold">
          {compact ? "Khảo sát chất lượng giảng dạy" : SYSTEM_NAME}
        </p>
      </div>
    </div>
  );
}
