import type { ReactElement } from "react";
import { redirect } from "next/navigation";

import { ProfileShell } from "@/components/layout/ProfileShell";
import { FoodPreferencesForm } from "@/components/profiles/FoodPreferencesForm";
import { Card } from "@/components/ui/Card";
import { fetchProfile } from "@/lib/api";
import { auth } from "@/lib/auth";

export default async function OnboardingFoodPage({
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
      pageTitle="Food preferences"
      pageDescription="Likes, dislikes, allergies, and supplement interest — used when generating your meal plan."
    >
      <Card>
        <FoodPreferencesForm profileId={profileId} />
      </Card>
    </ProfileShell>
  );
}
