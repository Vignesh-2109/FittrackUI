import type { ReactElement } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { ProfileCreateForm } from "@/components/profiles/ProfileCreateForm";
import { Card } from "@/components/ui/Card";
import { auth } from "@/lib/auth";

export default async function NewProfilePage(): Promise<ReactElement> {
  const session = await auth();
  if (!session?.accessToken) {
    redirect("/login");
  }

  return (
    <main className="mx-auto max-w-xl space-y-6 p-6 md:p-10">
      <Card>
        <PageHeader
          eyebrow="Onboarding · Step 1"
          title="Create a profile"
          description="Basics, lifestyle, and location. You can add several profiles per account — for example separate cuts and bulks."
        />
        <div className="mt-8 border-t border-white/[0.06] pt-8">
          <ProfileCreateForm />
        </div>
        <Link href="/profiles" className="mt-8 inline-flex text-sm text-zinc-500 transition hover:text-accent">
          ← Back to profiles
        </Link>
      </Card>
    </main>
  );
}
