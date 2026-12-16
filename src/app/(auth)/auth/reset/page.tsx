"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { AmbientGradientBackground } from "@/components/backgrounds/AmbientGradientBackground";
import { CapablLoadingScreen } from "@/components/brand/CapablLoadingScreen";
import { CapablLogo } from "@/components/brand/CapablLogo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/Typography";

function ResetPasswordView() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("This reset link is incomplete or invalid. Request a new one on the Sign In page.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not update your password. Please try again.");
        setSubmitting(false);
        return;
      }
      setCompleted(true);
    } catch {
      setError("Connection error—unable to update your password right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-transparent px-6 py-12 text-[#F5F3EE]">
      <AmbientGradientBackground position="top" />
      <div className="relative z-10 w-full max-w-md space-y-6">
        <Link href="/" className="inline-flex items-center">
          <CapablLogo variant="compact" size="md" wordmarkClassName="text-base" />
        </Link>

        <Card variant="featured" padding="lg" className="space-y-5">
          <div>
            <PageHeading as="h1">Set a new password</PageHeading>
            <p className="type-body-sm mt-1 text-[#999999]">
              This reset link works once and expires after 30 minutes.
            </p>
          </div>

          {!token && !completed && (
            <div className="space-y-3 rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 px-3.5 py-3 text-xs text-[#C77D75]">
              <p>This reset link is missing or incomplete.</p>
              <Link href="/auth" className="inline-block underline text-[#F5F3EE]">
                Request a new reset link
              </Link>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 px-3.5 py-2.5 text-xs text-[#C77D75]"
            >
              {error}
            </div>
          )}

          {completed ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-md border border-[#91A58C]/40 bg-[#91A58C]/10 px-3.5 py-3 text-xs text-[#91A58C]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Your password has been updated, and you have been signed out
                  of other devices.
                </span>
              </div>
              <Link href="/auth" className="block">
                <Button size="lg" className="w-full">
                  <span>Continue to Sign In</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="new-password"
                  className="block text-xs font-medium text-[#999999]"
                >
                  New password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="new-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={128}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="h-10 w-full rounded-md border border-[#292929] bg-[#111111] pl-3 pr-10 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8C86] transition-colors hover:text-[#F5F3EE]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={1.6} />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-medium text-[#999999]"
                >
                  Confirm new password
                </label>
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={128}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>Update Password</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                  </>
                )}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={<CapablLoadingScreen label="Loading password reset..." />}
    >
      <ResetPasswordView />
    </Suspense>
  );
}
