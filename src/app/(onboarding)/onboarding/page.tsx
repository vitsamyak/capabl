import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolveUserGitHubConnection } from "@/lib/github/connection";
import { SessionProviderWrapper } from "@/components/providers/SessionProviderWrapper";
import { DemoModeBanner } from "@/components/layout/DemoModeBanner";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";

export const metadata: Metadata = {
  title: "Onboarding",
  description:
    "Set up your CAPABL Professional Digital Twin across skills, resume, GitHub, and evidence.",
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const stepParamRaw = Array.isArray(resolvedSearchParams.step)
    ? resolvedSearchParams.step[0]
    : resolvedSearchParams.step;
  const githubParamRaw = Array.isArray(resolvedSearchParams.github)
    ? resolvedSearchParams.github[0]
    : resolvedSearchParams.github;
  const parsedStepParam = stepParamRaw ? Number.parseInt(stepParamRaw, 10) : NaN;
  const initialStepOverride =
    Number.isFinite(parsedStepParam) && parsedStepParam >= 1 && parsedStepParam <= 8
      ? parsedStepParam
      : githubParamRaw === "connected"
        ? 6
        : undefined;
  const githubJustConnected = githubParamRaw === "connected";

  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth?callbackUrl=/onboarding");
  }

  const [user, artifacts] = await Promise.all([
    db.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        location: true,
        headline: true,
        educationInstitution: true,
        educationDegree: true,
        graduationYear: true,
        targetRole: true,
        selectedSkills: true,
        onboardingStep: true,
        onboardingCompleted: true,
        githubUsername: true,
        githubConnectedAt: true,
        githubPrivateCodeConsent: true,
        resumeFileName: true,
        resumeParsedAt: true,
        isDemo: true,
      },
    }),
    db.evidenceArtifact.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        title: true,
        subtitle: true,
        sourceUrl: true,
        metadata: true,
        verified: true,
        createdAt: true,
      },
    }),
  ]);

  if (!user) {
    redirect("/auth?callbackUrl=/onboarding");
  }

  const serializedArtifacts = artifacts.map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
    metadata:
      item.metadata && typeof item.metadata === "object"
        ? (item.metadata as Record<string, unknown>)
        : null,
  }));

  const isDemo = Boolean(user.isDemo || session.user.isDemo);
  const githubConnection = isDemo
    ? {
        connected: false,
        needsReconnect: false,
        githubUsername: null,
        githubConnectedAt: null,
      }
    : await resolveUserGitHubConnection(user.id);

  return (
    <SessionProviderWrapper>
      {isDemo && <DemoModeBanner />}
      <OnboardingWizard
        initialUser={{
          ...user,
          githubConnected: githubConnection.connected,
          githubNeedsReconnect: githubConnection.needsReconnect,
          githubUsername: githubConnection.githubUsername,
          githubConnectedAt:
            githubConnection.githubConnectedAt?.toISOString() ?? null,
          resumeParsedAt: user.resumeParsedAt?.toISOString() ?? null,
        }}
        initialArtifacts={serializedArtifacts}
        initialStepOverride={initialStepOverride}
        githubJustConnected={githubJustConnected}
        githubOAuthEnabled={
          !isDemo &&
          Boolean(
            process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
          )
        }
        isDemo={isDemo}
      />
    </SessionProviderWrapper>
  );
}
