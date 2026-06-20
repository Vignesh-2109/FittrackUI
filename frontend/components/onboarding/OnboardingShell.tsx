import type { ReactNode } from "react";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";

export function OnboardingShell({
  eyebrow,
  title,
  description,
  children,
  backHref,
  backLabel,
}: Readonly<{
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  backHref: string;
  backLabel: string;
}>): JSX.Element {
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6 md:p-10">
      <Card>
        <PageHeader eyebrow={eyebrow} title={title} description={description} />
        <div className="mt-8 border-t border-white/[0.06] pt-8">{children}</div>
        <Link
          href={backHref}
          className="mt-8 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-accent"
        >
          <span aria-hidden>←</span>
          {backLabel}
        </Link>
      </Card>
    </main>
  );
}
