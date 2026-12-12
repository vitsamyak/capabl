import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthView } from "@/components/auth/AuthView";
import { CapablLoadingScreen } from "@/components/brand/CapablLoadingScreen";
import { isJudgeDemoEnabled } from "@/lib/demo/judge-seed";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in, create a CAPABL account, or launch an isolated Judge Demo workspace.",
};

export default function AuthPage() {
  const judgeDemoEnabled = isJudgeDemoEnabled();

  return (
    <Suspense
      fallback={<CapablLoadingScreen label="Loading authentication..." />}
    >
      <AuthView judgeDemoEnabled={judgeDemoEnabled} />
    </Suspense>
  );
}
