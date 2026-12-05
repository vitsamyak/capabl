"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FileText,
  GitBranch,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";

type AuthTab = "signin" | "register" | "forgot";

export function AuthView({
  judgeDemoEnabled = false,
}: {
  judgeDemoEnabled?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "register" ? "register" : "signin";
  const explicitCallback = searchParams.get("callbackUrl");
  const callbackUrl = explicitCallback || "/dashboard";

  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleJudgeDemo() {
    setError(null);
    setNotice(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/judge-demo", {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          data.error || "Judge demo access is unavailable in this environment."
        );
        setDemoLoading(false);
        return;
      }
      router.push(data.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      setError("Network error while initializing Judge Demo workspace.");
      setDemoLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (tab === "forgot") {
      setLoading(true);
      try {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Unable to request password reset.");
        } else {
          setNotice(
            data.message ||
              "If an account exists for that email address, password reset instructions have been issued."
          );
        }
      } catch {
        setError("Network error — unable to submit password reset request.");
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      if (tab === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Registration failed.");
          setLoading(false);
          return;
        }
      }

      const signInResult = await signIn("credentials", {
        email,
        password,
        ...(requiresTwoFactor
          ? useBackupCode
            ? { backupCode: totpCode }
            : { totpCode }
          : {}),
        redirect: false,
      });

      if (signInResult?.error) {
        const code = (signInResult as { code?: string }).code;
        if (code === "2FA_REQUIRED") {
          setRequiresTwoFactor(true);
          setNotice(
            "Enter the 6-digit code from your authenticator app to finish signing in."
          );
          setLoading(false);
          return;
        }
        if (code === "TOTP_REPLAYED") {
          setError(
            "That code was already used. Wait for the next 30-second authenticator code."
          );
          setLoading(false);
          return;
        }
        if (code === "INVALID_2FA") {
          setError("Invalid authenticator or recovery code.");
          setLoading(false);
          return;
        }
        if (signInResult.error === "Configuration") {
          setError(
            "Authentication service encountered a configuration or runtime mismatch. Restart the server or verify environment configuration."
          );
          setLoading(false);
          return;
        }
        setError("Invalid email or password.");
        setLoading(false);
        return;
      }

      const destination =
        explicitCallback || (tab === "register" ? "/onboarding" : "/dashboard");
      router.push(destination);
      router.refresh();
    } catch {
      setError("Network error — unable to authenticate right now.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0B0B] text-[#F5F3EE] lg:flex-row">
      {/* Left Column: Form */}
      <div className="flex flex-1 flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#292929] bg-[#171717] font-display text-sm font-semibold text-[#C6B99F]">
              C
            </div>
            <div className="flex flex-col">
              <span className="font-display text-base font-semibold leading-none text-[#F5F3EE]">
                CAPABL
              </span>
              <span className="mt-1 text-[10px] uppercase tracking-[0.08em] text-[#707070]">
                Digital Twin
              </span>
            </div>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#292929] bg-[#171717] px-3 py-1 text-[11px] font-medium text-[#999999]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C6B99F]" />
            Turn Potential Into Proof
          </span>
        </div>

        <div className="mx-auto my-10 w-full max-w-md space-y-6">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F5F3EE]">
              {tab === "signin" && "Welcome back"}
              {tab === "register" && "Create your Capabl account"}
              {tab === "forgot" && "Reset your password"}
            </h1>
            <p className="mt-1.5 text-sm text-[#999999]">
              {tab === "signin" &&
                "Access your AI-powered Professional Digital Twin."}
              {tab === "register" &&
                "Start transforming engineering artifacts into verified proof."}
              {tab === "forgot" &&
                "Enter your email to request a password reset link."}
            </p>
          </div>

          {judgeDemoEnabled && (
            <div className="space-y-2.5 rounded-lg border border-[#C6B99F]/35 bg-[#171717] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
                  <Compass className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Hackathon Evaluation Access
                </span>
                <span className="rounded border border-[#292929] bg-[#111111] px-2 py-0.5 text-[10px] text-[#999999]">
                  Zero Setup
                </span>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                disabled={demoLoading || loading}
                onClick={handleJudgeDemo}
                className="w-full border-[#C6B99F]/45 bg-[#1D1D1D] text-[#F5F3EE] hover:border-[#C6B99F] hover:bg-[#242424]"
              >
                {demoLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#C6B99F]" />
                    <span>Initializing Judge Workspace...</span>
                  </>
                ) : (
                  <>
                    <span>Explore as Judge</span>
                    <ArrowRight
                      className="h-4 w-4 text-[#C6B99F]"
                      strokeWidth={1.6}
                    />
                  </>
                )}
              </Button>
              <p className="text-xs text-[#999999]">
                Instant access to the complete Capabl experience. No
                registration required.
              </p>
              <p className="text-[11px] text-[#707070]">
                Judges share a fictional demo workspace — temporary changes may
                be visible to other concurrent judges and can be reset anytime.
              </p>
            </div>
          )}

          {/* Segmented Tabs */}
          <div className="grid grid-cols-3 rounded-md border border-[#292929] bg-[#171717] p-1">
            {(
              [
                { id: "signin", label: "Sign In" },
                { id: "register", label: "Create Account" },
                { id: "forgot", label: "Forgot Password" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setRequiresTwoFactor(false);
                  setTotpCode("");
                  setUseBackupCode(false);
                  setError(null);
                  setNotice(null);
                }}
                className={cn(
                  "rounded py-2 text-xs font-medium transition-colors duration-150",
                  tab === item.id
                    ? "bg-[#C6B99F] text-[#0B0B0B]"
                    : "text-[#999999] hover:text-[#F5F3EE]"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="space-y-5 rounded-lg border border-[#292929] bg-[#171717] p-6">
            {tab !== "forgot" && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="w-full"
                  onClick={() => signIn("google", { callbackUrl })}
                >
                  <span className="font-display font-semibold text-[#C6B99F]">
                    G
                  </span>
                  <span>Continue with Google</span>
                </Button>

                <div className="relative flex items-center justify-center">
                  <span className="h-px w-full bg-[#292929]" />
                  <span className="whitespace-nowrap bg-[#171717] px-3 text-xs text-[#707070]">
                    or continue with email
                  </span>
                  <span className="h-px w-full bg-[#292929]" />
                </div>
              </>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 px-3.5 py-2.5 text-xs text-[#C77D75]"
              >
                {error}
              </div>
            )}

            {notice && (
              <div className="rounded-md border border-[#91A58C]/40 bg-[#91A58C]/10 px-3.5 py-2.5 text-xs text-[#91A58C]">
                {notice}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === "register" && (
                <div>
                  <label
                    htmlFor="name"
                    className="block text-xs font-medium text-[#999999]"
                  >
                    Full name
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Samyak"
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-[#999999]"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (requiresTwoFactor) {
                      setRequiresTwoFactor(false);
                      setTotpCode("");
                    }
                  }}
                  placeholder="name@company.com"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                />
              </div>

              {tab !== "forgot" && (
                <div>
                  <label
                    htmlFor="password"
                    className="block text-xs font-medium text-[#999999]"
                  >
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (requiresTwoFactor) {
                          setRequiresTwoFactor(false);
                          setTotpCode("");
                        }
                      }}
                      placeholder="••••••••"
                      className="h-10 w-full rounded-md border border-[#292929] bg-[#111111] pl-3 pr-10 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#707070] hover:text-[#F5F3EE]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" strokeWidth={1.6} />
                      ) : (
                        <Eye className="h-4 w-4" strokeWidth={1.6} />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {tab === "signin" && requiresTwoFactor && (
                <div className="space-y-2 rounded-md border border-[#C6B99F]/30 bg-[#111111] p-3.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="totp-code"
                      className="block text-xs font-medium text-[#C6B99F]"
                    >
                      {useBackupCode
                        ? "8-Character Recovery Code"
                        : "6-Digit Authenticator Code"}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setUseBackupCode((prev) => !prev);
                        setTotpCode("");
                      }}
                      className="text-[11px] text-[#999999] underline hover:text-[#F5F3EE]"
                    >
                      {useBackupCode
                        ? "Use authenticator app"
                        : "Use recovery code"}
                    </button>
                  </div>
                  <input
                    id="totp-code"
                    type="text"
                    required
                    autoFocus
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder={useBackupCode ? "ABCD-EFGH" : "123456"}
                    className="h-10 w-full rounded-md border border-[#292929] bg-[#171717] px-3 font-mono text-sm tracking-widest text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>
              )}

              {tab === "signin" && (
                <label className="flex items-center gap-2 text-xs text-[#999999]">
                  <input
                    type="checkbox"
                    checked={keepSignedIn}
                    onChange={(e) => setKeepSignedIn(e.target.checked)}
                    className="h-4 w-4 rounded border-[#292929] bg-[#111111] accent-[#C6B99F]"
                  />
                  Keep me signed in
                </label>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={loading || demoLoading}
                className="w-full"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>
                      {tab === "signin" && "Sign In"}
                      {tab === "register" && "Create Account"}
                      {tab === "forgot" && "Send Reset Link"}
                    </span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#707070]">
          <span>© {new Date().getFullYear()} CAPABL. All rights reserved.</span>
          <div className="flex gap-4">
            <span>Privacy</span>
            <span>Terms</span>
            <span>Security</span>
          </div>
        </div>
      </div>

      {/* Right Column: Quiet Showcase */}
      <div className="hidden flex-1 flex-col justify-center border-l border-[#292929] bg-[#111111] px-12 py-16 lg:flex">
        <div className="mx-auto w-full max-w-lg space-y-8">
          <div className="rounded-lg border border-[#292929] bg-[#171717] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <BrainCircuit className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 font-display font-semibold text-[#F5F3EE]">
                    <span>Elena Rostova</span>
                    <CheckCircle2
                      className="h-4 w-4 text-[#91A58C]"
                      strokeWidth={1.6}
                    />
                  </div>
                  <p className="text-xs text-[#999999]">
                    Staff Systems Architect • Twin v2.4
                  </p>
                </div>
              </div>
              <span className="rounded border border-[#292929] bg-[#1D1D1D] px-2.5 py-1 text-xs font-medium tabular-nums text-[#91A58C]">
                98% Synced
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-[#292929] bg-[#1D1D1D] px-2.5 py-1 text-xs text-[#999999]">
                <GitBranch
                  className="h-3.5 w-3.5 text-[#C6B99F]"
                  strokeWidth={1.5}
                />
                GitHub Verified
              </span>
              <span className="inline-flex items-center gap-1.5 rounded border border-[#292929] bg-[#1D1D1D] px-2.5 py-1 text-xs text-[#999999]">
                <FileText
                  className="h-3.5 w-3.5 text-[#C6B99F]"
                  strokeWidth={1.5}
                />
                Resume Parsed
              </span>
            </div>

            <div className="mt-6 space-y-3 border-t border-[#292929] pt-4">
              <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.08em] text-[#707070]">
                <span>Verified Competencies</span>
                <span className="text-[#C6B99F]">Illustrative Profile</span>
              </div>
              {[
                { label: "Distributed Systems", pct: 96 },
                { label: "AI / ML Architecture", pct: 92 },
                { label: "Cloud Native Infrastructure", pct: 89 },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className="flex justify-between text-xs text-[#F5F3EE]">
                    <span>{bar.label}</span>
                    <span className="tabular-nums text-[#C6B99F]">
                      {bar.pct}%
                    </span>
                  </div>
                  <ProgressBar
                    value={bar.pct}
                    tone="champagne"
                    className="mt-1.5"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#F5F3EE]">
              Your Skills. Your Digital Twin. Your Future.
            </h2>
            <p className="text-sm leading-relaxed text-[#999999]">
              Capture, synthesize, and prove your technical capabilities through
              an evidence-backed Capabl Digital Twin.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
