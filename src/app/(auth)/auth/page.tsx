import { Suspense } from "react";
import { AuthView } from "@/components/auth/AuthView";
import { isJudgeDemoEnabled } from "@/lib/demo/judge-seed";

export const dynamic = "force-dynamic";

export default function AuthPage() {
  const judgeDemoEnabled = isJudgeDemoEnabled();

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0B0B0B] text-sm text-[#999999]">
          Loading authentication...
        </div>
      }
    >
      <AuthView judgeDemoEnabled={judgeDemoEnabled} />
    </Suspense>
  );
}
