import { redirect } from "next/navigation";
import { auth, isGitHubOAuthEnabled } from "@/lib/auth";
import { db } from "@/lib/db";
import { SettingsView } from "@/components/settings/SettingsView";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth");
  }

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      targetRole: true,
      bio: true,
      publicHandle: true,
      isPublic: true,
      twoFactorEnabled: true,
      notifyAssessments: true,
      notifyTwinUpdates: true,
      notifyRecruiters: true,
      accentColor: true,
      githubUsername: true,
      resumeFileName: true,
      isDemo: true,
    },
  });

  if (!user) {
    redirect("/auth");
  }

  return (
    <SettingsView
      initialUser={{
        ...user,
        isDemo: Boolean(user.isDemo || session.user.isDemo),
      }}
      githubOAuthEnabled={isGitHubOAuthEnabled}
    />
  );
}
