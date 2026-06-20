import type { ReactNode } from "react";
import Link from "next/link";

import { cn } from "@/lib/cn";

export function AppNavLink({
  href,
  children,
  icon,
  className,
}: Readonly<{
  href: string;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}>): JSX.Element {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-sm text-zinc-200 transition hover:border-accent/35 hover:bg-white/[0.06] hover:text-white",
        className,
      )}
    >
      {icon}
      {children}
    </Link>
  );
}
