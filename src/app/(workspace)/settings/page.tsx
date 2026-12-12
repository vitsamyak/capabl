import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, isGitHubOAuthEnabled } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolveUserGitHubConnection } from "@/lib/github/connection";
import { SettingsView } from "@/components/settings/SettingsView";

export const metadata: Metadata = {
  title: "Settings | CAPABL",
  description:
    "Manage your CAPABL profile, security, 2FA, GitHub and resume connections, privacy, and preferences.",
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const githubParamRaw = Array.isArray(resolvedSearchParams.github)
    ? resolvedSearchParams.github[0]
    : resolvedSearchParams.github;
  const githubJustConnected = githubParamRaw === "connected";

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
      githubPrivateCodeConsent: true,
      resumeFileName: true,
      isDemo: true,
    },
  });

  if (!user) {
    redirect("/auth");
  }

  const isDemo = Boolean(user.isDemo || session.user.isDemo);
  const githubConnection = isDemo
    ? {
        connected: false,
        needsReconnect: false,
        githubUsername: null,
      }
    : await resolveUserGitHubConnection(user.id);

  return (
    <SettingsView
      initialUser={{
        ...user,
        githubConnected: githubConnection.connected,
        githubNeedsReconnect: githubConnection.needsReconnect,
        githubUsername: githubConnection.githubUsername,
        isDemo,
      }}
      githubOAuthEnabled={isGitHubOAuthEnabled}
      githubJustConnected={githubJustConnected}
    />
  );
}
