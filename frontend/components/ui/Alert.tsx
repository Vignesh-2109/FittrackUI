import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

import { cn } from "@/lib/cn";

type AlertVariant = "error" | "success" | "info";

const styles: Record<AlertVariant, string> = {
  error: "border-danger/30 bg-danger/10 text-red-200",
  success: "border-accent/30 bg-accent/10 text-zinc-100",
  info: "border-sky-500/25 bg-sky-500/10 text-sky-100",
};

const icons: Record<AlertVariant, ReactNode> = {
  error: <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden />,
  success: <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />,
  info: <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" aria-hidden />,
};

export function Alert({
  variant,
  title,
  children,
  className,
}: Readonly<{
  variant: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}>): JSX.Element {
  return (
    <div
      role="alert"
      className={cn("flex gap-3 rounded-xl border p-4 text-sm leading-relaxed", styles[variant], className)}
    >
      {icons[variant]}
      <div className="min-w-0 flex-1">
        {title ? <p className="font-medium text-white">{title}</p> : null}
        <div className={title ? "mt-1 text-zinc-300" : "text-zinc-300"}>{children}</div>
      </div>
    </div>
  );
}
