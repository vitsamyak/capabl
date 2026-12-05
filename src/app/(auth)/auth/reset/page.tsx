"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

function ResetPasswordView() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Reset token is missing from this URL.");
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
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
        setSubmitting(false);
        return;
      }
      setCompleted(true);
    } catch {
      setError("Network error — unable to reset password right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0B0B] px-6 py-12 text-[#F5F3EE]">
      <div className="w-full max-w-md space-y-6">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#292929] bg-[#171717] font-display text-sm font-semibold text-[#C6B99F]">
            C
          </div>
          <span className="font-display text-base font-semibold text-[#F5F3EE]">
            CAPABL
          </span>
        </Link>

        <div className="space-y-5 rounded-lg border border-[#292929] bg-[#171717] p-6">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#F5F3EE]">
              Set a new password
            </h1>
            <p className="mt-1 text-xs text-[#999999]">
              This recovery link is single-use and expires after 30 minutes.
            </p>
          </div>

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
                  Your password has been updated and all prior sessions were
                  invalidated.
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
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                />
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
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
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
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0B0B0B] text-sm text-[#999999]">
          Loading password reset...
        </div>
      }
    >
      <ResetPasswordView />
    </Suspense>
  );
}
