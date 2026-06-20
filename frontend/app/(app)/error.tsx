"use client";

import type { ReactElement } from "react";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function AppError({
  error,
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>): ReactElement {
  return (
    <main className="flex min-h-[50vh] items-center justify-center p-6 md:p-10">
      <Card className="max-w-md text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-muted text-danger">
          <AlertTriangle className="h-7 w-7" strokeWidth={1.5} aria-hidden />
        </div>
        <h1 className="text-xl font-semibold text-white">Something went wrong</h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          {error.message || "An unexpected error occurred. Your data is safe — try again."}
        </p>
        <Button type="button" className="mt-6 w-full" label="Try again" onClick={() => reset()} />
      </Card>
    </main>
  );
}
