"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  GitBranch,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

type AuthTab = "signin" | "register" | "forgot";

function AuthView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "register" ? "register" : "signin";
  const callbackUrl = searchParams.get("callbackUrl") || "/settings";

  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (tab === "forgot") {
      setNotice(
        "If an account matches that email, password reset instructions have been queued."
      );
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
        redirect: false,
      });

      if (signInResult?.error) {
        setError("Invalid email or password.");
        setLoading(false);
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Network error — unable to authenticate right now.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#080808] text-[#e5e2e1] lg:flex-row">
      {/* Left Column: Form */}
      <div className="flex flex-1 flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4055ff] font-display text-lg font-extrabold text-white">
              C
            </div>
            <div className="flex flex-col">
              <span className="font-display text-lg font-bold text-white leading-none">
                CAPABL
              </span>
              <span className="mt-1 text-[11px] text-[#929292]">
                Digital Twin AI
              </span>
            </div>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#151515] px-3 py-1 text-xs font-medium text-[#c5c5d9]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4055ff]" />
            Turn Potential Into Proof
          </span>
        </div>

        <div className="mx-auto my-10 w-full max-w-md space-y-6">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              {tab === "signin" && "Welcome back"}
              {tab === "register" && "Create your Capabl account"}
              {tab === "forgot" && "Reset your password"}
            </h1>
            <p className="mt-1.5 text-sm text-[#929292]">
              {tab === "signin" &&
                "Access your AI-powered Professional Digital Twin."}
              {tab === "register" &&
                "Start transforming engineering artifacts into verified proof."}
              {tab === "forgot" &&
                "Enter your email to request a password reset link."}
            </p>
          </div>

          {/* Segmented Tabs */}
          <div className="grid grid-cols-3 rounded-full border border-white/[0.08] bg-[#151515] p-1">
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
                  setError(null);
                  setNotice(null);
                }}
                className={cn(
                  "rounded-full py-2 text-xs font-semibold transition-all duration-150",
                  tab === item.id
                    ? "bg-[#4055ff] text-white"
                    : "text-[#929292] hover:text-white"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 space-y-5">
            {tab !== "forgot" && (
              <>
                <button
                  type="button"
                  onClick={() => signIn("google", { callbackUrl })}
                  className="flex w-full items-center justify-center gap-2.5 rounded-full border border-white/[0.08] bg-[#1b1b1b] py-2.5 text-sm font-medium text-white hover:border-white/20 transition-colors"
                >
                  <span className="font-display font-bold text-[#bcc2ff]">
                    G
                  </span>
                  <span>Continue with Google</span>
                </button>

                <div className="relative flex items-center justify-center">
                  <span className="h-px w-full bg-white/[0.08]" />
                  <span className="bg-[#151515] px-3 text-xs text-[#929292] whitespace-nowrap">
                    or continue with email
                  </span>
                  <span className="h-px w-full bg-white/[0.08]" />
                </div>
              </>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-[#ef4444]/30 bg-[#93000a]/40 px-3.5 py-2.5 text-xs text-[#ffb4ab]"
              >
                {error}
              </div>
            )}

            {notice && (
              <div className="rounded-lg border border-[#22c55e]/30 bg-[#22c55e]/10 px-3.5 py-2.5 text-xs text-[#22c55e]">
                {notice}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === "register" && (
                <div>
                  <label
                    htmlFor="name"
                    className="block text-xs font-medium text-[#c5c5d9]"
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
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/[0.08] bg-[#1b1b1b] px-3 text-sm text-white placeholder:text-[#6f6f7e] focus:border-[#4055ff] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-[#c5c5d9]"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="mt-1.5 h-10 w-full rounded-lg border border-white/[0.08] bg-[#1b1b1b] px-3 text-sm text-white placeholder:text-[#6f6f7e] focus:border-[#4055ff] focus:outline-none"
                />
              </div>

              {tab !== "forgot" && (
                <div>
                  <label
                    htmlFor="password"
                    className="block text-xs font-medium text-[#c5c5d9]"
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
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-10 w-full rounded-lg border border-white/[0.08] bg-[#1b1b1b] pl-3 pr-10 text-sm text-white placeholder:text-[#6f6f7e] focus:border-[#4055ff] focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#929292] hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {tab === "signin" && (
                <label className="flex items-center gap-2 text-xs text-[#929292]">
                  <input
                    type="checkbox"
                    checked={keepSignedIn}
                    onChange={(e) => setKeepSignedIn(e.target.checked)}
                    className="h-4 w-4 rounded border-white/20 bg-[#151515] text-[#4055ff]"
                  />
                  Keep me signed in
                </label>
              )}

              <button
                type="submit"
                disabled={loading}
                className="primary-glow flex w-full items-center justify-center gap-2 rounded-full bg-[#4055ff] py-2.5 font-display text-sm font-semibold text-white disabled:opacity-60"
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
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#929292]">
          <span>© {new Date().getFullYear()} CAPABL. All rights reserved.</span>
          <div className="flex gap-4">
            <span>Privacy</span>
            <span>Terms</span>
            <span>Security</span>
          </div>
        </div>
      </div>

      {/* Right Column: Showcase */}
      <div className="hidden flex-1 flex-col justify-center border-l border-white/[0.08] bg-[#131313] px-12 py-16 lg:flex">
        <div className="mx-auto w-full max-w-lg space-y-8">
          <div className="rounded-2xl border border-white/[0.08] bg-[#1c1b1b] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#4055ff]/20 text-[#bcc2ff]">
                  <BrainCircuit className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 font-display font-semibold text-white">
                    <span>Elena Rostova</span>
                    <CheckCircle2 className="h-4 w-4 text-[#bcc2ff]" />
                  </div>
                  <p className="text-xs text-[#929292]">
                    Staff Systems Architect • Twin v2.4
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-[#4055ff]/30 bg-[#4055ff]/15 px-3 py-1 text-xs font-semibold text-[#bcc2ff] tabular-nums">
                98% Synced
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#151515] px-3 py-1 text-xs text-[#c5c5d9]">
                <GitBranch className="h-3.5 w-3.5 text-[#bcc2ff]" />
                GitHub Verified
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#151515] px-3 py-1 text-xs text-[#c5c5d9]">
                <FileText className="h-3.5 w-3.5 text-[#bcc2ff]" />
                Resume Parsed
              </span>
            </div>

            <div className="mt-6 space-y-3 border-t border-white/[0.06] pt-4">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8f8fa2]">
                <span>Verified Competencies</span>
                <span className="text-[#bcc2ff]">Illustrative Profile</span>
              </div>
              {[
                { label: "Distributed Systems", pct: 96 },
                { label: "AI / ML Architecture", pct: 92 },
                { label: "Cloud Native Infrastructure", pct: 89 },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className="flex justify-between text-xs text-white">
                    <span>{bar.label}</span>
                    <span className="tabular-nums">{bar.pct}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#111111]">
                    <div
                      className="h-full rounded-full bg-[#4055ff]"
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-white">
              Your Skills. Your Digital Twin. Your Future.
            </h2>
            <p className="text-sm leading-relaxed text-[#929292]">
              Capture, synthesize, and prove your technical capabilities through
              an evidence-backed Capabl Digital Twin.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080808] text-sm text-[#929292]">
          Loading authentication...
        </div>
      }
    >
      <AuthView />
    </Suspense>
  );
}
