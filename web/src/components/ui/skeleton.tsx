import { cn } from "@/lib/utils";

/** بلوک خالی لودینگ با پالس آرام؛ در حالت کاهش حرکت، فقط رنگ ثابت. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-md bg-[var(--surface-3)] motion-reduce:animate-none",
        className
      )}
    />
  );
}
