import type { ReactElement } from "react";
import { redirect } from "next/navigation";

import { ProfileShell } from "@/components/layout/ProfileShell";
import { GoalForm } from "@/components/profiles/GoalForm";
import { Card } from "@/components/ui/Card";
import { fetchProfile } from "@/lib/api";
import { auth } from "@/lib/auth";

export default async function OnboardingGoalPage({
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
      pageTitle="Your goal"
      pageDescription="Choose weight loss, muscle gain, or strength. We run a feasibility check before saving."
    >
      <Card>
        <GoalForm profileId={profileId} />
      </Card>
    </ProfileShell>
  );
}
