import type { ReactElement } from "react";
import { redirect } from "next/navigation";

import { ProfileShell } from "@/components/layout/ProfileShell";
import { PlanStubPanel } from "@/components/profiles/PlanStubPanel";
import { Card } from "@/components/ui/Card";
import { fetchProfile } from "@/lib/api";
import { auth } from "@/lib/auth";

export default async function OnboardingPlanPage({
  params,
}: Readonly<{
  params: { profileId: string };
}>): Promise<ReactElement> {
  const session = await auth();
  if (!session?.accessToken) {
    redirect("/login");
  }
  const { profileId } = params;

  let profile;
  try {
    profile = await fetchProfile(session.accessToken, profileId);
  } catch {
    redirect("/profiles");
  }

  return (
    <ProfileShell
      profileId={profileId}
      profile={profile}
      pageTitle="AI plan generation"
      pageDescription="Queue a background job to create your meal plan and gym schedule. Requires Redis and a Celery worker."
    >
      <Card>
        <PlanStubPanel profileId={profileId} />
      </Card>
    </ProfileShell>
  );
}
