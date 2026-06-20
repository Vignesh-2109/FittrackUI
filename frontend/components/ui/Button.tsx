"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: ButtonVariant;
  isLoading?: boolean;
  icon?: ReactNode;
  className?: string;
}

export function Button({
  label,
  variant = "primary",
  isLoading = false,
  icon,
  className = "",
  disabled,
  type = "button",
  ...rest
}: ButtonProps): JSX.Element {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-45 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-ink";
  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-accent text-accent-foreground shadow-glow hover:brightness-110 active:scale-[0.98]",
    secondary:
      "border border-white/[0.1] bg-white/[0.04] text-zinc-100 hover:border-accent/35 hover:bg-white/[0.07] active:scale-[0.99]",
    ghost: "text-accent hover:bg-accent/10 border border-transparent",
  };

  return (
    <button
      type={type}
      className={cn(base, variants[variant], className)}
      disabled={disabled ?? isLoading}
      {...rest}
    >
      {isLoading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden /> : icon}
      {label}
    </button>
  );
}
