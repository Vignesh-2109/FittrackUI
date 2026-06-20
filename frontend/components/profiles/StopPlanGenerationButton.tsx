"use client";

import type { ReactElement } from "react";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { Octagon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { cancelPlanGeneration } from "@/lib/api";

export interface StopPlanGenerationButtonProps {
  profileId: string;
  onStopped?: (status: string) => void;
  className?: string;
}

export function StopPlanGenerationButton({
  profileId,
  onStopped,
  className = "",
}: Readonly<StopPlanGenerationButtonProps>): ReactElement | null {
  const { data: session } = useSession();
  const token = session?.accessToken ?? "";
  const [isStopping, setIsStopping] = useState(false);

  async function onStop(): Promise<void> {
    if (!token) {
      toast.error("Not signed in");
      return;
    }
    setIsStopping(true);
    try {
      const res = await cancelPlanGeneration(token, profileId);
      onStopped?.(res.status);
      toast.success("Generation stopped", { description: res.detail });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not stop generation.";
      toast.error("Stop failed", { description: msg });
    } finally {
      setIsStopping(false);
    }
  }

  return (
    <Button
      type="button"
      variant="secondary"
      label={isStopping ? "Stopping…" : "Stop generation"}
      icon={<Octagon className="h-4 w-4" aria-hidden />}
      onClick={() => void onStop()}
      isLoading={isStopping}
      disabled={isStopping}
      className={`border-danger/30 text-danger hover:border-danger/50 hover:bg-danger/10 ${className}`}
    />
  );
}
