import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SessionProviderWrapper } from "@/components/providers/SessionProviderWrapper";
import { DemoModeBanner } from "@/components/layout/DemoModeBanner";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";

export default async function OnboardingPage() {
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

  return (
    <SessionProviderWrapper>
      {isDemo && <DemoModeBanner />}
      <OnboardingWizard
        initialUser={{
          ...user,
          githubConnectedAt: user.githubConnectedAt?.toISOString() ?? null,
          resumeParsedAt: user.resumeParsedAt?.toISOString() ?? null,
        }}
        initialArtifacts={serializedArtifacts}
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
