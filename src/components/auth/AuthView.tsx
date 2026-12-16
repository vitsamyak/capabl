"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import BlurText from "@/components/BlurText";
import ShinyText from "@/components/ShinyText";
import { AmbientGradientBackground } from "@/components/backgrounds/AmbientGradientBackground";
import { BrandIcon } from "@/components/brand/BrandIcons";
import { CapablLogo } from "@/components/brand/CapablLogo";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { ProgressBar } from "@/components/ui/progress";
import {
  EditorialText,
  EyebrowLabel,
  PageHeading,
} from "@/components/ui/Typography";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_SPRING,
} from "@/lib/motion/tokens";
import { cn } from "@/lib/utils";

type AuthTab = "signin" | "register" | "forgot";

export function sanitizeCallbackUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  return null;
}

export function mapAuthErrorMessage(errorCode: string | null | undefined): string | null {
  if (!errorCode) return null;
  switch (errorCode) {
    case "OAuthAccountNotLinked":
      return "An account with this email already exists using a different sign-in method. Sign in with your original method first, then connect additional accounts in Settings.";
    case "AccessDenied":
      return "Sign-in was canceled or access was denied.";
    case "Configuration":
      return "Sign-in provider configuration is incomplete right now. Please use email and password or try again later.";
    case "Verification":
      return "Your verification link has expired or was already used.";
    case "CredentialsSignin":
      return "Invalid email or password.";
    case "OAuthSignin":
    case "OAuthCallbackError":
    case "OAuthCreateAccount":
    case "Callback":
      return "Social sign-in could not be completed. Please try again or sign in with email and password.";
    default:
      return "Sign-in could not be completed. Please sign in with email or try again.";
  }
}

function extractRegisterErrorMessage(data: {
  error?: string;
  details?: Record<string, string[] | undefined>;
}): string {
  if (data.details) {
    for (const messages of Object.values(data.details)) {
      if (Array.isArray(messages) && messages.length > 0 && messages[0]) {
        return messages[0];
      }
    }
  }
  return data.error || "Registration failed. Please check your details and try again.";
}

export function AuthView({
  judgeDemoEnabled = false,
  googleOAuthEnabled = true,
  githubOAuthEnabled = false,
}: {
  judgeDemoEnabled?: boolean;
  googleOAuthEnabled?: boolean;
  githubOAuthEnabled?: boolean;
}) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const initialTab: AuthTab =
    tabParam === "register"
      ? "register"
      : tabParam === "forgot"
        ? "forgot"
        : "signin";
  const explicitCallback = sanitizeCallbackUrl(searchParams.get("callbackUrl"));
  const callbackUrl = explicitCallback || "/dashboard";
  const oauthError = searchParams.get("error");

  const [tabOverride, setTabOverride] = useState<{
    param: string | null;
    tab: AuthTab;
  } | null>(null);
  const tab: AuthTab =
    tabOverride && tabOverride.param === tabParam ? tabOverride.tab : initialTab;
  const setTab = (next: AuthTab) =>
    setTabOverride({ param: tabParam, tab: next });

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoadingProvider, setOauthLoadingProvider] = useState<
    "google" | "github" | null
  >(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    oauthKey: string | null;
    message: string | null;
  } | null>(null);
  const error =
    errorState && errorState.oauthKey === oauthError
      ? errorState.message
      : mapAuthErrorMessage(oauthError);
  const setError = (message: string | null) =>
    setErrorState({ oauthKey: oauthError, message });
  const [notice, setNotice] = useState<string | null>(null);

  const anyBusy =
    loading || demoLoading || oauthLoadingProvider !== null;

  async function handleOAuthSignIn(provider: "google" | "github") {
    setError(null);
    setNotice(null);
    setOauthLoadingProvider(provider);
    try {
      await signIn(provider, { callbackUrl });
    } catch {
      setOauthLoadingProvider(null);
      setError(
        `${provider === "google" ? "Google" : "GitHub"} sign-in isn't available right now.`
      );
    }
  }

  async function handleJudgeDemo() {
    setError(null);
    setNotice(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/judge-demo", {
        method: "POST",
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        redirectTo?: string;
      };
      if (!res.ok) {
        setError(
          data.error || "Instant demo access is temporarily unavailable."
        );
        setDemoLoading(false);
        return;
      }
      window.location.assign(sanitizeCallbackUrl(data.redirectTo) || "/onboarding");
    } catch {
      setError("Connection error while starting your demo workspace. Please try again.");
      setDemoLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const normalizedEmail = email.trim().toLowerCase();

    if (tab === "forgot") {
      setLoading(true);
      try {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: normalizedEmail }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          message?: string;
        };
        if (!res.ok) {
          setError(data.error || "Could not send password reset instructions.");
        } else {
          setNotice(
            data.message ||
              "If an account matches that email, we've sent password reset instructions."
          );
        }
      } catch {
        setError("Connection error—could not send the reset request. Please try again.");
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    let createdAccount = false;
    try {
      if (tab === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: normalizedEmail,
            password,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          details?: Record<string, string[] | undefined>;
        };
        if (!res.ok) {
          setError(extractRegisterErrorMessage(data));
          setLoading(false);
          return;
        }
        createdAccount = true;
      }

      const signInResult = await signIn("credentials", {
        email: normalizedEmail,
        password,
        ...(requiresTwoFactor
          ? useBackupCode
            ? { backupCode: totpCode.trim() }
            : { totpCode: totpCode.trim() }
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
            "That code was already used. Wait for the next code in your authenticator app."
          );
          setLoading(false);
          return;
        }
        if (code === "INVALID_2FA") {
          setError(
            "That code didn't match. Check your authenticator app or recovery code and try again."
          );
          setLoading(false);
          return;
        }
        if (createdAccount) {
          setTab("signin");
          setNotice("Account created! Please sign in with your new credentials.");
          setLoading(false);
          return;
        }
        if (signInResult.error === "Configuration") {
          setError(
            "Sign-in is temporarily unavailable right now. Please try again later."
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
      window.location.assign(destination);
    } catch {
      if (createdAccount) {
        setTab("signin");
        setNotice("Account created! Please sign in with your new password.");
      } else {
        setError("Connection error—unable to sign in right now. Please try again.");
      }
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent text-[#F5F3EE] lg:flex-row">
      {/* Left Column: Editorial Form Experience */}
      <div className="relative flex flex-1 flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center">
            <CapablLogo
              variant="primary"
              size="md"
              subtitle="Digital Twin"
              wordmarkClassName="text-base"
            />
          </Link>
          <Badge variant="neutral" dot className="border-[#292929] bg-[#141414]">
            Turn Potential Into Proof
          </Badge>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATION.normal, ease: MOTION_EASE.editorial }}
          className="mx-auto my-10 w-full max-w-md space-y-6"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.editorial }}
            >
              <PageHeading as="h1">
                {tab === "signin" && "Welcome back"}
                {tab === "register" && "Create your Capabl account"}
                {tab === "forgot" && "Reset your password"}
              </PageHeading>
              <p className="type-body-sm mt-1.5 text-[#999999]">
                {tab === "signin" && "Sign in to see your skills and progress."}
                {tab === "register" &&
                  "Start turning your real projects and code into verified proof."}
                {tab === "forgot" &&
                  "Enter your email to request a password reset link."}
              </p>
            </motion.div>
          </AnimatePresence>

          {judgeDemoEnabled && (
            <Card variant="featured" padding="sm" className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#C6B99F]">
                  <Compass className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Instant Judge Access
                </span>
                <Badge variant="neutral">No Sign-Up Needed</Badge>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                disabled={anyBusy}
                onClick={handleJudgeDemo}
                className="w-full border-[#C6B99F]/45 bg-[#1D1D1D] text-[#F5F3EE] hover:border-[#C6B99F] hover:bg-[#242424]"
              >
                {demoLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#C6B99F]" />
                    <span>Starting Demo Workspace...</span>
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
                Try the full CAPABL experience right away in an isolated private
                browser workspace.
              </p>
            </Card>
          )}

          {/* Segmented Tabs with Shared Layout Pill */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-3 rounded-lg border border-[#292929] bg-[#141414] p-1"
          >
            {(
              [
                { id: "signin", label: "Sign In" },
                { id: "register", label: "Create Account" },
                { id: "forgot", label: "Forgot Password" },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setTab(item.id);
                    setRequiresTwoFactor(false);
                    setTotpCode("");
                    setUseBackupCode(false);
                    setError(null);
                    setNotice(null);
                  }}
                  className={cn(
                    "relative rounded-md py-2 text-xs font-medium transition-colors duration-150",
                    active ? "text-[#0B0B0B]" : "text-[#999999] hover:text-[#F5F3EE]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={MOTION_SPRING.indicator}
                      className="absolute inset-0 rounded-md bg-[#C6B99F]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>

          <Card variant="default" padding="lg" className="space-y-5">
            {tab !== "forgot" && (googleOAuthEnabled || githubOAuthEnabled) && (
              <>
                <div className="space-y-2.5">
                  {googleOAuthEnabled && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="lg"
                      disabled={anyBusy}
                      className="w-full"
                      onClick={() => void handleOAuthSignIn("google")}
                    >
                      {oauthLoadingProvider === "google" ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#C6B99F]" />
                      ) : (
                        <BrandIcon name="google" size={16} tone="monochrome" />
                      )}
                      <span>
                        {oauthLoadingProvider === "google"
                          ? "Connecting to Google..."
                          : "Continue with Google"}
                      </span>
                    </Button>
                  )}

                  {githubOAuthEnabled && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="lg"
                      disabled={anyBusy}
                      className="w-full"
                      onClick={() => void handleOAuthSignIn("github")}
                    >
                      {oauthLoadingProvider === "github" ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#C6B99F]" />
                      ) : (
                        <BrandIcon name="github" size={16} tone="monochrome" />
                      )}
                      <span>
                        {oauthLoadingProvider === "github"
                          ? "Connecting to GitHub..."
                          : "Continue with GitHub"}
                      </span>
                    </Button>
                  )}
                </div>

                <div className="relative flex items-center justify-center">
                  <span className="h-px w-full bg-[#292929]" />
                  <span className="whitespace-nowrap bg-[#171717] px-3 text-xs text-[#8E8C86]">
                    or continue with email
                  </span>
                  <span className="h-px w-full bg-[#292929]" />
                </div>
              </>
            )}

            <AnimatePresence initial={false}>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="alert"
                  className="rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 px-3.5 py-2.5 text-xs text-[#C77D75]"
                >
                  {error}
                </motion.div>
              )}

              {notice && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="status"
                  className="rounded-md border border-[#91A58C]/40 bg-[#91A58C]/10 px-3.5 py-2.5 text-xs text-[#91A58C]"
                >
                  {notice}
                </motion.div>
              )}
            </AnimatePresence>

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
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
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
                  name="email"
                  type="email"
                  autoComplete="email"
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
                  className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                />
              </div>

              {tab !== "forgot" && (
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="block text-xs font-medium text-[#999999]"
                    >
                      Password
                    </label>
                    {tab === "signin" && (
                      <button
                        type="button"
                        onClick={() => {
                          setTab("forgot");
                          setRequiresTwoFactor(false);
                          setTotpCode("");
                          setError(null);
                          setNotice(null);
                        }}
                        className="text-[11px] text-[#999999] hover:text-[#C6B99F] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={
                        tab === "register" ? "new-password" : "current-password"
                      }
                      required
                      minLength={tab === "register" ? 8 : 1}
                      maxLength={128}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (requiresTwoFactor) {
                          setRequiresTwoFactor(false);
                          setTotpCode("");
                        }
                      }}
                      placeholder="••••••••"
                      className="h-10 w-full rounded-md border border-[#292929] bg-[#111111] pl-3 pr-10 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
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
                  {tab === "register" && (
                    <p className="mt-1.5 text-[11px] text-[#8E8C86]">
                      Use at least 8 characters.
                    </p>
                  )}
                </div>
              )}

              {tab === "signin" && requiresTwoFactor && (
                <div className="space-y-2 rounded-md border border-[#C6B99F]/35 bg-[#111111] p-3.5">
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
                    name="totpCode"
                    type="text"
                    autoComplete="one-time-code"
                    required
                    autoFocus
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder={useBackupCode ? "ABCD-EFGH" : "123456"}
                    className="h-10 w-full rounded-md border border-[#292929] bg-[#171717] px-3 font-mono text-sm tracking-widest text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={anyBusy}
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

              {tab === "forgot" && (
                <button
                  type="button"
                  onClick={() => {
                    setTab("signin");
                    setError(null);
                    setNotice(null);
                  }}
                  className="block w-full text-center text-xs text-[#999999] hover:text-[#F5F3EE] hover:underline"
                >
                  Back to Sign In
                </button>
              )}
            </form>
          </Card>
        </motion.div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8E8C86]">
          <span>© {new Date().getFullYear()} CAPABL. All rights reserved.</span>
          <div className="flex gap-4">
            <Link href="/about-project" className="hover:text-[#F5F3EE]">
              Project Overview
            </Link>
            <Link href="/#preview" className="hover:text-[#F5F3EE]">
              How It Works
            </Link>
            <Link href="/" className="hover:text-[#F5F3EE]">
              Home
            </Link>
          </div>
        </div>
      </div>

      {/* Right Column: Cinematic Editorial Twin Showcase */}
      <div className="relative hidden flex-1 flex-col justify-center overflow-hidden border-l border-[#292929] bg-[#111111]/55 px-12 py-16 backdrop-blur-sm lg:flex">
        <AmbientGradientBackground position="split" intensity="medium" />

        <div className="relative z-10 mx-auto w-full max-w-lg space-y-8">
          <InteractiveCard featured padding="lg" className="shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#C6B99F]/30 bg-[#1D1D1D] text-[#C6B99F]">
                  <BrainCircuit className="h-5 w-5" strokeWidth={1.6} />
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
              <Badge variant="verified" dot>
                Sample Profile
              </Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="neutral" className="bg-[#1D1D1D] text-[#F5F3EE]">
                <BrandIcon name="github" size={13} tone="champagne" />
                GitHub Connected
              </Badge>
              <Badge variant="neutral" className="bg-[#1D1D1D] text-[#F5F3EE]">
                <FileText className="h-3.5 w-3.5 text-[#C6B99F]" strokeWidth={1.6} />
                Resume Added
              </Badge>
              <Badge variant="champagne">
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                Sandbox Verified
              </Badge>
            </div>

            <div className="mt-6 space-y-3 border-t border-[#292929] pt-4">
              <div className="flex items-center justify-between">
                <EyebrowLabel tone="muted">Skills Supported by Work</EyebrowLabel>
                <span className="font-mono text-[11px] text-[#C6B99F]">
                  Sample Preview
                </span>
              </div>
              {[
                { label: "Distributed Systems", pct: 96 },
                { label: "AI & ML Systems", pct: 92 },
                { label: "Cloud Infrastructure", pct: 89 },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className="flex justify-between text-xs text-[#F5F3EE]">
                    <span>{bar.label}</span>
                    <span className="font-mono tabular-nums text-[#C6B99F]">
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
          </InteractiveCard>

          <div className="space-y-2.5">
            <ShinyText
              text="EVIDENCE-BACKED PROFESSIONAL IDENTITY"
              color="#C6B99F"
              shineColor="#F5F3EE"
              speed={5}
              trigger="loop"
              delay={2.5}
              className="font-mono text-[11px] font-medium uppercase tracking-[0.12em]"
            />
            <h2 className="type-h1 text-[#F5F3EE]">
              <BlurText
                as="span"
                text="Your Skills."
                delay={30}
                animateBy="words"
                direction="top"
                trigger="load"
                className="inline-flex font-display"
              />{" "}
              Your{" "}
              <EditorialText tone="champagne" className="inline-block">
                Digital Twin.
              </EditorialText>{" "}
              Your Future.
            </h2>
            <p className="type-body-sm leading-relaxed text-[#999999]">
              Collect, verify, and share what you can actually build with a
              proof-backed CAPABL Digital Twin—secured with TOTP 2FA and explicit
              GitHub privacy consent controls.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
