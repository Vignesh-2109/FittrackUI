import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/cn";

export function Card({
  children,
  className,
  ...rest
}: Readonly<HTMLAttributes<HTMLDivElement> & { children: ReactNode }>): JSX.Element {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/[0.08] bg-ink-card/90 p-6 shadow-card backdrop-blur-md sm:p-8",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
