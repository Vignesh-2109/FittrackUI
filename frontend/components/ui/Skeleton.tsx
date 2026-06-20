"use client";

import { cn } from "@/lib/cn";

export function Skeleton({ className }: Readonly<{ className?: string }>): JSX.Element {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg bg-zinc-800/50 before:absolute before:inset-0 before:animate-shimmer before:bg-gradient-to-r before:from-transparent before:via-white/[0.07] before:to-transparent",
        className,
      )}
      aria-hidden
    />
  );
}
