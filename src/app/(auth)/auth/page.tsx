import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthView } from "@/components/auth/AuthView";
import { CapablLoadingScreen } from "@/components/brand/CapablLoadingScreen";
import {
  auth,
  isGitHubOAuthEnabled,
  isGoogleOAuthEnabled,
} from "@/lib/auth";
import { isJudgeDemoEnabled } from "@/lib/demo/judge-seed";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in, create a CAPABL account, or launch an isolated Judge Demo workspace.",
};

function sanitizeCallback(raw: string | undefined): string | null {
  if (!raw) return null;
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return null;
}

export default async function AuthPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const errorParam = Array.isArray(resolvedSearchParams.error)
    ? resolvedSearchParams.error[0]
    : resolvedSearchParams.error;
  const callbackParam = Array.isArray(resolvedSearchParams.callbackUrl)
    ? resolvedSearchParams.callbackUrl[0]
    : resolvedSearchParams.callbackUrl;

  const session = await auth();
  if (session?.user?.id && !session.user.isDemo && !errorParam) {
    redirect(sanitizeCallback(callbackParam) ?? "/dashboard");
  }

  const judgeDemoEnabled = isJudgeDemoEnabled();

  return (
    <Suspense
      fallback={<CapablLoadingScreen label="Loading authentication..." />}
    >
      <AuthView
        judgeDemoEnabled={judgeDemoEnabled}
        googleOAuthEnabled={isGoogleOAuthEnabled}
        githubOAuthEnabled={isGitHubOAuthEnabled}
      />
    </Suspense>
  );
}
