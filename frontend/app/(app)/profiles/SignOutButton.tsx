"use client";

import type { ReactElement } from "react";
import { useState } from "react";
import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";

export function SignOutButton(): ReactElement {
  const [busy, setBusy] = useState(false);

  return (
    <Button
      type="button"
      variant="secondary"
      label="Sign out"
      icon={<LogOut className="h-4 w-4" aria-hidden />}
      isLoading={busy}
      onClick={async () => {
        setBusy(true);
        toast.message("Signing you out…");
        await signOut({ callbackUrl: "/login" });
        setBusy(false);
      }}
    />
  );
}
