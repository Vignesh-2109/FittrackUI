"use client";

import type { ReactElement } from "react";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Bell, Mail } from "lucide-react";
import { toast } from "sonner";

import { ProfileShell } from "@/components/layout/ProfileShell";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { fetchProfile, patchProfile, postProfileEmailTest } from "@/lib/api";
import { cn } from "@/lib/cn";

export default function ProfileSettingsPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const profileId = params.profileId as string;
  const { data: session, status } = useSession();
  const token = session?.accessToken ?? "";

  const [enabled, setEnabled] = useState(false);
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof fetchProfile>> | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [busy, setBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoadingProfile(true);
    setError(null);
    try {
      const p = await fetchProfile(token, profileId);
      setProfile(p);
      setEnabled(p.email_reminders_enabled);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not load profile.";
      setError(msg);
      toast.error("Profile unavailable", { description: msg });
    } finally {
      setLoadingProfile(false);
    }
  }, [token, profileId]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    if (status === "authenticated") void load();
  }, [status, load, router]);

  const saveToggle = async (next: boolean): Promise<void> => {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      await patchProfile(token, profileId, { email_reminders_enabled: next });
      setEnabled(next);
      toast.success(next ? "Reminders on" : "Reminders off", {
        description: next
          ? "We will email your login address on the UTC schedule."
          : "Automated emails are off for this profile.",
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Save failed.";
      setError(msg);
      toast.error("Could not update setting", { description: msg });
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async (): Promise<void> => {
    if (!token) return;
    setTestBusy(true);
    setError(null);
    try {
      const r = await postProfileEmailTest(token, profileId);
      toast.success("Test email sent", { description: r.detail });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Test send failed.";
      setError(msg);
      toast.error("Test email failed", { description: msg });
    } finally {
      setTestBusy(false);
    }
  };

  if (status === "loading") {
    return (
      <main className="mx-auto max-w-lg p-6 md:p-10">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="mt-6 h-40 w-full rounded-2xl" />
      </main>
    );
  }

  return (
    <ProfileShell
      profileId={profileId}
      profile={profile}
      pageTitle="Settings"
      pageDescription="Email reminders for this profile. Daily nudge at 8:00 PM UTC if no calories logged; weekly summary Sundays at 8:00 PM UTC."
    >
      {error && !loadingProfile ? (
        <Alert variant="error" title="Something went wrong">
          {error}
        </Alert>
      ) : null}

      {loadingProfile ? (
        <Card className="space-y-4">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-12 w-48 rounded-xl" />
        </Card>
      ) : (
        <Card className="space-y-6">
          <label
            className={cn(
              "flex cursor-pointer items-start gap-4 rounded-xl border p-5 transition",
              enabled ? "border-accent/40 bg-accent/5" : "border-white/[0.08] bg-white/[0.02] hover:border-white/15",
            )}
          >
            <Bell className="mt-0.5 h-6 w-6 shrink-0 text-accent" aria-hidden />
            <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-white">Email reminders</p>
                <p className="mt-1 text-sm leading-relaxed text-zinc-500">
                  Sent to your login email when Resend is configured on the server.
                </p>
              </div>
              <input
                type="checkbox"
                className="h-5 w-5 shrink-0 rounded border-white/20 bg-ink text-accent focus:ring-accent"
                checked={enabled}
                disabled={busy || !token}
                onChange={(ev) => void saveToggle(ev.target.checked)}
                aria-label="Enable email reminders"
              />
            </div>
          </label>

          <Button
            type="button"
            variant="secondary"
            label={testBusy ? "Sending…" : "Send test email"}
            icon={<Mail className="h-4 w-4" aria-hidden />}
            isLoading={testBusy}
            disabled={!token}
            onClick={() => void sendTest()}
          />
        </Card>
      )}
    </ProfileShell>
  );
}
