"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { signIn } from "next-auth/react";
import {
  Bell,
  Check,
  Copy,
  Download,
  FileText,
  KeyRound,
  Lock,
  Moon,
  Palette,
  RefreshCw,
  ShieldCheck,
  Upload,
  User as UserIcon,
} from "lucide-react";
import { BrandIcon } from "@/components/brand/BrandIcons";
import BlurText from "@/components/BlurText";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { IntegrationSyncBanner } from "@/components/ui/IntegrationSyncBanner";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { PageHeading } from "@/components/ui/Typography";
import { ConfirmActionDialog } from "@/components/ui/WorkspaceInteractions";
import { useIntegrationSync } from "@/hooks/useIntegrationSync";
import { MOTION_SPRING } from "@/lib/motion/tokens";
import { staggerContainer, staggerItem } from "@/lib/motion/variants";
import { getSyncStateLabel, isSyncInProgress } from "@/lib/sync/lifecycle";
import { cn } from "@/lib/utils";

export interface SettingsUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  targetRole: string | null;
  bio: string | null;
  publicHandle: string | null;
  isPublic: boolean;
  twoFactorEnabled: boolean;
  notifyAssessments: boolean;
  notifyTwinUpdates: boolean;
  notifyRecruiters: boolean;
  accentColor: string;
  githubConnected?: boolean;
  githubNeedsReconnect?: boolean;
  githubUsername: string | null;
  githubPrivateCodeConsent?: boolean;
  resumeFileName: string | null;
  isDemo?: boolean;
}

type CategoryFilter = "all" | "profile" | "integrations" | "preferences";

const ACCENT_OPTIONS = [
  { hex: "#C6B99F", label: "Champagne" },
  { hex: "#91A58C", label: "Sage" },
  { hex: "#C6A56B", label: "Warm Ochre" },
] as const;

export function SettingsView({
  initialUser,
  githubOAuthEnabled = false,
  githubJustConnected = false,
}: {
  initialUser: SettingsUser;
  githubOAuthEnabled?: boolean;
  githubJustConnected?: boolean;
}) {
  const router = useRouter();
  const resumeInputRef = useRef<HTMLInputElement | null>(null);
  const lastResumeFileRef = useRef<File | null>(null);
  const githubReturnHandledRef = useRef(false);
  const [filter, setFilter] = useState<CategoryFilter>("all");
  const [githubConnected, setGithubConnected] = useState<boolean>(
    Boolean(initialUser.githubConnected || initialUser.githubUsername)
  );
  const [githubUsername, setGithubUsername] = useState<string | null>(
    initialUser.githubUsername
  );
  const [githubPrivateCodeConsent, setGithubPrivateCodeConsent] = useState(
    Boolean(initialUser.githubPrivateCodeConsent)
  );
  const [savingConsent, setSavingConsent] = useState(false);
  const [resumeFileName, setResumeFileName] = useState<string | null>(
    initialUser.resumeFileName
  );
  const [disconnectingGithub, setDisconnectingGithub] = useState(false);
  const [confirmDisconnectOpen, setConfirmDisconnectOpen] = useState(false);

  const { records: syncRecords, runSync } = useIntegrationSync({
    platforms: ["github", "resume"],
    initialSeeds: {
      github:
        initialUser.githubConnected || initialUser.githubUsername
          ? {
              lastSyncedSummary: initialUser.githubUsername
                ? `Connected to @${initialUser.githubUsername}`
                : "GitHub account connected",
            }
          : undefined,
      resume: initialUser.resumeFileName
        ? {
            lastSyncedSummary: `Resume on file: ${initialUser.resumeFileName}`,
          }
        : undefined,
    },
    onResumedJobComplete: async (platform) => {
      if (platform === "github") {
        const res = await fetch("/api/integrations/github", {
          cache: "no-store",
        });
        const statusData = await res.json().catch(() => ({}));
        if (res.ok && statusData.connected) {
          setGithubConnected(true);
          if (statusData.githubUsername) {
            setGithubUsername(statusData.githubUsername);
          }
        }
        router.refresh();
      }
    },
  });

  const syncingGithub =
    isSyncInProgress(syncRecords.github.state) || disconnectingGithub;
  const uploadingResume = isSyncInProgress(syncRecords.resume.state);

  const [savedProfileBaseline, setSavedProfileBaseline] = useState({
    name: initialUser.name || "",
    targetRole: initialUser.targetRole || "Senior Full-Stack Engineer",
    bio: initialUser.bio || "",
  });
  const [name, setName] = useState(initialUser.name || "");
  const [targetRole, setTargetRole] = useState(
    initialUser.targetRole || "Senior Full-Stack Engineer"
  );
  const [bio, setBio] = useState(initialUser.bio || "");

  const [publicHandle, setPublicHandle] = useState(
    initialUser.publicHandle || ""
  );
  const [isPublic, setIsPublic] = useState(initialUser.isPublic);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(
    initialUser.twoFactorEnabled
  );
  const [notifyAssessments, setNotifyAssessments] = useState(
    initialUser.notifyAssessments
  );
  const [notifyTwinUpdates, setNotifyTwinUpdates] = useState(
    initialUser.notifyTwinUpdates
  );
  const [notifyRecruiters, setNotifyRecruiters] = useState(
    initialUser.notifyRecruiters
  );
  const [accentColor, setAccentColor] = useState(
    initialUser.accentColor || "#C6B99F"
  );

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const [twoFactorSetupData, setTwoFactorSetupData] = useState<{
    secret: string;
    otpauthUri: string;
    qrDataUrl: string;
  } | null>(null);
  const [twoFactorVerifyCode, setTwoFactorVerifyCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [showDisable2faForm, setShowDisable2faForm] = useState(false);
  const [disable2faPassword, setDisable2faPassword] = useState("");
  const [disable2faCode, setDisable2faCode] = useState("");
  const [twoFactorBusy, setTwoFactorBusy] = useState(false);

  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isDemo = Boolean(initialUser.isDemo);
  const isGithubConnected = Boolean(githubConnected || githubUsername);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);

  const hasUnsavedProfile =
    name !== savedProfileBaseline.name ||
    targetRole !== savedProfileBaseline.targetRole ||
    bio !== savedProfileBaseline.bio;

  useEffect(() => {
    if (!githubJustConnected || isDemo || githubReturnHandledRef.current) {
      return;
    }
    githubReturnHandledRef.current = true;

    void (async () => {
      try {
        const res = await fetch("/api/integrations/github", {
          cache: "no-store",
        });
        const statusData = await res.json().catch(() => ({}));
        if (res.ok && statusData.connected) {
          setGithubConnected(true);
          if (statusData.githubUsername) {
            setGithubUsername(statusData.githubUsername);
          }
          await handleGithubSync();
        } else {
          setGithubConnected(false);
          setErrorMessage(
            "GitHub authorization wasn't completed or needs to be reconnected. Please click Connect GitHub again."
          );
        }
      } catch {
        setErrorMessage("Could not verify your GitHub connection right now.");
      } finally {
        router.replace("/settings", { scroll: false });
        router.refresh();
      }
    })();
    // Only run once when returning from GitHub OAuth callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [githubJustConnected, isDemo]);

  async function handleDemoReset() {
    setResettingDemo(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(data.error || "Unable to reset your demo workspace.");
      } else {
        setConfirmResetOpen(false);
        window.location.assign(data.redirectTo || "/onboarding");
      }
    } catch {
      setErrorMessage("Network error resetting demo data.");
    } finally {
      setResettingDemo(false);
    }
  }

  async function patchSettings(
    payload: Record<string, unknown>,
    successText: string
  ) {
    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Could not save your settings.");
        return false;
      }
      setStatusMessage(successText);
      return true;
    } catch {
      setErrorMessage(
        "Connection error while saving settings. Please try again."
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  const showProfile = filter === "all" || filter === "profile";
  const showIntegrations = filter === "all" || filter === "integrations";
  const showPreferences = filter === "all" || filter === "preferences";

  const publicPath = `/twin/${publicHandle || "member"}`;

  async function handleCopyPublicUrl() {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${publicPath}`
        : publicPath;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      setErrorMessage(
        "Could not copy link automatically. Please copy the path manually."
      );
    }
  }

  async function handleGithubSync() {
    setStatusMessage(null);
    setErrorMessage(null);
    await runSync(
      "github",
      async ({ signal, setStage, pollJob }) => {
        setStage("connecting", "Connecting to GitHub API...");
        const res = await fetch("/api/integrations/github?async=true", {
          method: "POST",
          signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Unable to sync GitHub repositories.");
        }

        if (res.status === 202 && data.job?.id) {
          const completedJob = await pollJob(data.job.id as string);
          const jobResult = (completedJob.result ?? {}) as {
            githubUsername?: string;
            importedCount?: number;
            unchangedCount?: number;
            unchanged?: boolean;
          };
          const statusRes = await fetch("/api/integrations/github", {
            cache: "no-store",
            signal,
          });
          const statusData = await statusRes.json().catch(() => ({}));
          if (statusRes.ok && statusData.connected) {
            setGithubConnected(true);
            if (statusData.githubUsername || jobResult.githubUsername) {
              setGithubUsername(
                statusData.githubUsername || jobResult.githubUsername
              );
            }
          }
          router.refresh();
          return {
            importedCount:
              typeof jobResult.importedCount === "number"
                ? jobResult.importedCount
                : Array.isArray(statusData.artifacts)
                  ? statusData.artifacts.length
                  : 0,
            unchanged: Boolean(jobResult.unchanged),
          };
        }

        setStage(
          "processing",
          "Processing repository evidence for your Digital Twin..."
        );
        setGithubConnected(true);
        if (data.githubUsername) setGithubUsername(data.githubUsername);
        router.refresh();
        return {
          importedCount: data.importedCount ?? data.syncedCount ?? 0,
          unchanged: Boolean(data.unchanged),
        };
      },
      {
        timeoutMs: 60_000,
        syncedCount: (d) =>
          typeof d.importedCount === "number" ? d.importedCount : null,
        completedMessage: (d) =>
          d.unchanged
            ? `GitHub is already up to date (${d.importedCount} repositories).`
            : `Synced ${d.importedCount} GitHub ${
                d.importedCount === 1 ? "repository" : "repositories"
              } into your Digital Twin.`,
      }
    );
  }

  async function handleToggleGithubConsent(nextValue: boolean) {
    setSavingConsent(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/integrations/github", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ githubPrivateCodeConsent: nextValue }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(
          data.error || "Unable to save repository privacy setting."
        );
        return;
      }
      setGithubPrivateCodeConsent(nextValue);
      setStatusMessage(
        nextValue
          ? "Private repository code snippets enabled for AI analysis."
          : "Private repositories set to metadata-only sync."
      );
    } catch {
      setErrorMessage("Network error while saving privacy preference.");
    } finally {
      setSavingConsent(false);
    }
  }

  async function handleGithubDisconnect() {
    setConfirmDisconnectOpen(false);
    setDisconnectingGithub(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/integrations/github", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(data.error || "Unable to disconnect GitHub.");
        return;
      }
      setGithubConnected(false);
      setGithubUsername(null);
      setStatusMessage("GitHub account disconnected and repo artifacts removed.");
      router.refresh();
    } catch {
      setErrorMessage("Network error while disconnecting GitHub.");
    } finally {
      setDisconnectingGithub(false);
    }
  }

  async function handleResumeUpload(file: File | undefined) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setErrorMessage("Upload a valid PDF or DOCX resume under 4MB.");
      return;
    }
    lastResumeFileRef.current = file;
    setStatusMessage(null);
    setErrorMessage(null);
    await runSync(
      "resume",
      async ({ signal, setStage }) => {
        setStage("connecting", `Uploading "${file.name}"...`);
        const formData = new FormData();
        formData.append("file", file);

        setStage("syncing", `Reading PDF or DOCX contents of "${file.name}"...`);
        const res = await fetch("/api/evidence/resume", {
          method: "POST",
          body: formData,
          signal,
        });
        setStage("processing", "Extracting structured skills and experience...");
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data.error || "Upload a valid PDF or DOCX resume under 4MB."
          );
        }
        const savedName = data.resumeFileName ?? file.name;
        setResumeFileName(savedName);
        router.refresh();
        return {
          resumeFileName: savedName,
          charCount:
            typeof data.artifact?.metadata?.charCount === "number"
              ? (data.artifact.metadata.charCount as number)
              : null,
        };
      },
      {
        timeoutMs: 60_000,
        syncedCount: (d) => d.charCount,
        completedMessage: (d) =>
          d.charCount !== null
            ? `Resume "${d.resumeFileName}" parsed (${d.charCount.toLocaleString()} characters read).`
            : `Resume "${d.resumeFileName}" parsed and stored.`,
      }
    );
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Editorial Header & Section Filter Bar */}
      <motion.section variants={staggerItem}>
        <InteractiveCard padding="lg" featured>
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <Badge variant="champagne" dot>
                Account &amp; Integrations
              </Badge>
              <PageHeading as="h1" className="mt-2">
                <BlurText
                  as="span"
                  text="Settings"
                  delay={28}
                  animateBy="words"
                  direction="top"
                  trigger="load"
                  className="inline-flex font-display"
                />
              </PageHeading>
              <p className="type-body-sm mt-1 text-[#999999]">
                Manage your personal profile, security controls, connected
                accounts, and privacy preferences.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Settings categories"
              className="inline-flex flex-wrap rounded-lg border border-[#292929] bg-[#111111] p-1"
            >
              {(
                [
                  { id: "all", label: "All" },
                  { id: "profile", label: "Profile & Security" },
                  { id: "integrations", label: "Connected Accounts" },
                  { id: "preferences", label: "Privacy & Workspace" },
                ] as const
              ).map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(item.id)}
                    className={cn(
                      "relative rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors duration-150",
                      active
                        ? "text-[#0B0B0B]"
                        : "text-[#999999] hover:text-[#F5F3EE]"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-category-tab"
                        transition={MOTION_SPRING.indicator}
                        className="absolute inset-0 rounded-md bg-[#C6B99F]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </InteractiveCard>
      </motion.section>

      {isDemo && (
        <motion.div
          variants={staggerItem}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C6B99F]/35 bg-[#171717] px-5 py-3.5 text-xs"
        >
          <div>
            <p className="font-semibold text-[#C6B99F]">
              Private Judge Demo Workspace
            </p>
            <p className="mt-0.5 text-[#999999]">
              Your private demo progress stays separate from other judges.
              Password, 2FA, public URL handle, and external account linking
              are locked in demo mode.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setConfirmResetOpen(true)}
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Reset Demo</span>
          </Button>
        </motion.div>
      )}

      {statusMessage && (
        <div className="rounded-lg border border-[#91A58C]/40 bg-[#91A58C]/10 px-4 py-3 text-xs font-medium text-[#91A58C]">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-[#C77D75]/40 bg-[#C77D75]/10 px-4 py-3 text-xs font-medium text-[#C77D75]"
        >
          {errorMessage}
        </div>
      )}

      {/* Profile & Account Row */}
      {showProfile && (
        <motion.div
          variants={staggerItem}
          className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
        >
          {/* Personal Profile */}
          <Card padding="lg" className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#111111] text-[#C6B99F]">
                  <UserIcon className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                      Personal Profile
                    </h2>
                    {hasUnsavedProfile && (
                      <Badge variant="warning">Unsaved changes</Badge>
                    )}
                  </div>
                  <p className="text-xs text-[#8E8C86]">
                    Your Capabl identity and target career role
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {hasUnsavedProfile && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={saving}
                    onClick={() => {
                      setName(savedProfileBaseline.name);
                      setTargetRole(savedProfileBaseline.targetRole);
                      setBio(savedProfileBaseline.bio);
                    }}
                  >
                    Cancel
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  disabled={saving}
                  onClick={async () => {
                    const ok = await patchSettings(
                      { name, targetRole, bio },
                      "Personal profile saved."
                    );
                    if (ok) {
                      setSavedProfileBaseline({ name, targetRole, bio });
                    }
                  }}
                >
                  Save Profile
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#999999]">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#999999]">
                  Target Role
                </label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#999999]">
                Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your engineering focus, systems experience, and target impact..."
                className="mt-1.5 w-full rounded-md border border-[#292929] bg-[#111111] p-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
              />
            </div>
          </Card>

          {/* Account & Security Settings */}
          <Card padding="lg" className="space-y-4 lg:col-span-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#111111] text-[#C6B99F]">
                <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Account &amp; Security
                </h2>
                <p className="text-xs text-[#8E8C86]">
                  Credentials &amp; two-factor authentication
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#999999]">
                Email Address
              </label>
              <input
                type="email"
                readOnly
                value={initialUser.email}
                className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#8E8C86]"
              />
            </div>

            <div className="rounded-lg border border-[#292929] bg-[#111111] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <KeyRound
                    className="h-4 w-4 text-[#C6B99F]"
                    strokeWidth={1.6}
                  />
                  <div>
                    <p className="text-sm font-medium text-[#F5F3EE]">
                      Password
                    </p>
                    <p className="text-xs text-[#8E8C86]">
                      Update account credentials
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isDemo}
                  onClick={() => setShowPasswordForm((prev) => !prev)}
                >
                  {isDemo ? "Locked" : showPasswordForm ? "Cancel" : "Update"}
                </Button>
              </div>

              {showPasswordForm && (
                <div className="mt-4 space-y-3 border-t border-[#292929] pt-3">
                  <input
                    type="password"
                    placeholder="Current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="h-9 w-full rounded-md border border-[#292929] bg-[#171717] px-3 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                  />
                  <input
                    type="password"
                    placeholder="New password (min 8 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-9 w-full rounded-md border border-[#292929] bg-[#171717] px-3 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={saving || newPassword.length < 8}
                    onClick={async () => {
                      const ok = await patchSettings(
                        { currentPassword, newPassword },
                        "Password updated."
                      );
                      if (ok) {
                        setCurrentPassword("");
                        setNewPassword("");
                        setShowPasswordForm(false);
                      }
                    }}
                  >
                    {saving ? "Saving..." : "Save Password"}
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-lg border border-[#292929] bg-[#111111] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-[#F5F3EE]">
                      Two-Factor Auth (2FA)
                    </p>
                    <Badge variant={twoFactorEnabled ? "verified" : "neutral"}>
                      {twoFactorEnabled ? "Active" : "Off"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-[#8E8C86]">
                    {twoFactorEnabled
                      ? "Verified TOTP active on account"
                      : "Authenticator verification recommended"}
                  </p>
                </div>
                <ToggleSwitch
                  checked={twoFactorEnabled}
                  label="Toggle two-factor authentication"
                  onChange={async (next) => {
                    if (isDemo) {
                      setErrorMessage(
                        "Two-factor authentication is locked on the Judge Demo account."
                      );
                      return;
                    }
                    setStatusMessage(null);
                    setErrorMessage(null);
                    if (next) {
                      if (twoFactorSetupData) {
                        setTwoFactorSetupData(null);
                        return;
                      }
                      setTwoFactorBusy(true);
                      try {
                        const res = await fetch("/api/settings/2fa/setup", {
                          method: "POST",
                        });
                        const data = await res.json();
                        if (!res.ok) {
                          setErrorMessage(
                            data.error || "Unable to start 2FA setup."
                          );
                        } else {
                          setTwoFactorSetupData(data);
                          setRecoveryCodes(null);
                        }
                      } catch {
                        setErrorMessage("Network error starting 2FA setup.");
                      } finally {
                        setTwoFactorBusy(false);
                      }
                    } else {
                      setShowDisable2faForm((prev) => !prev);
                    }
                  }}
                />
              </div>

              {twoFactorSetupData && !twoFactorEnabled && (
                <div className="space-y-3 rounded-md border border-[#292929] bg-[#171717] p-4">
                  <p className="text-xs font-medium text-[#F5F3EE]">
                    1. Scan QR code with your authenticator app, or enter the
                    setup key manually:
                  </p>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={twoFactorSetupData.qrDataUrl}
                      alt="Authenticator QR code"
                      width={144}
                      height={144}
                      className="rounded border border-[#292929] bg-[#F5F3EE] p-1"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="text-[11px] uppercase tracking-wider text-[#8E8C86]">
                        Manual Setup Key
                      </p>
                      <code className="block break-all rounded border border-[#292929] bg-[#111111] px-2.5 py-2 font-mono text-xs text-[#C6B99F]">
                        {twoFactorSetupData.secret}
                      </code>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={twoFactorVerifyCode}
                      onChange={(e) => setTwoFactorVerifyCode(e.target.value)}
                      placeholder="Enter 6-digit verification code"
                      className="h-9 flex-1 rounded-md border border-[#292929] bg-[#111111] px-3 font-mono text-sm tracking-widest text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={
                        twoFactorBusy || twoFactorVerifyCode.trim().length < 6
                      }
                      onClick={async () => {
                        setTwoFactorBusy(true);
                        setErrorMessage(null);
                        setStatusMessage(null);
                        try {
                          const res = await fetch("/api/settings/2fa/verify", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ code: twoFactorVerifyCode }),
                          });
                          const data = await res.json();
                          if (!res.ok) {
                            setErrorMessage(
                              data.error || "Invalid verification code."
                            );
                          } else {
                            setTwoFactorEnabled(true);
                            setTwoFactorSetupData(null);
                            setTwoFactorVerifyCode("");
                            setRecoveryCodes(data.recoveryCodes ?? []);
                            setStatusMessage(
                              "Two-factor authentication verified and enabled."
                            );
                          }
                        } catch {
                          setErrorMessage("Network error verifying 2FA code.");
                        } finally {
                          setTwoFactorBusy(false);
                        }
                      }}
                    >
                      Verify &amp; Activate
                    </Button>
                  </div>
                </div>
              )}

              {recoveryCodes && recoveryCodes.length > 0 && (
                <div className="space-y-2 rounded-md border border-[#C6B99F]/40 bg-[#171717] p-4">
                  <p className="text-xs font-semibold text-[#C6B99F]">
                    Save your one-time recovery codes now (shown only once):
                  </p>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs text-[#F5F3EE] sm:grid-cols-4">
                    {recoveryCodes.map((code) => (
                      <div
                        key={code}
                        className="rounded border border-[#292929] bg-[#111111] px-2 py-1.5 text-center"
                      >
                        {code}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showDisable2faForm && twoFactorEnabled && (
                <div className="space-y-3 rounded-md border border-[#292929] bg-[#171717] p-4">
                  <p className="text-xs text-[#999999]">
                    Confirm your password and a valid authenticator or recovery
                    code to disable 2FA:
                  </p>
                  <input
                    type="password"
                    value={disable2faPassword}
                    onChange={(e) => setDisable2faPassword(e.target.value)}
                    placeholder="Current password"
                    className="h-9 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                  />
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={disable2faCode}
                      onChange={(e) => setDisable2faCode(e.target.value)}
                      placeholder="6-digit TOTP or recovery code"
                      className="h-9 flex-1 rounded-md border border-[#292929] bg-[#111111] px-3 font-mono text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={twoFactorBusy}
                      onClick={async () => {
                        setTwoFactorBusy(true);
                        setErrorMessage(null);
                        setStatusMessage(null);
                        try {
                          const res = await fetch("/api/settings/2fa/disable", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              currentPassword: disable2faPassword,
                              code: disable2faCode,
                            }),
                          });
                          const data = await res.json();
                          if (!res.ok) {
                            setErrorMessage(
                              data.error || "Unable to disable 2FA."
                            );
                          } else {
                            setTwoFactorEnabled(false);
                            setShowDisable2faForm(false);
                            setDisable2faPassword("");
                            setDisable2faCode("");
                            setRecoveryCodes(null);
                            setStatusMessage(
                              "Two-factor authentication disabled."
                            );
                          }
                        } catch {
                          setErrorMessage("Network error disabling 2FA.");
                        } finally {
                          setTwoFactorBusy(false);
                        }
                      }}
                    >
                      Confirm Disable
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </motion.div>
      )}

      {/* Connected Accounts Row */}
      {showIntegrations && (
        <motion.div
          variants={staggerItem}
          className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2"
        >
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#111111]">
                  <BrandIcon name="github" size={18} tone="champagne" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                    Connected GitHub Account
                  </h2>
                  <p className="text-xs text-[#8E8C86]">
                    Import repositories and languages into your Digital Twin
                  </p>
                </div>
              </div>
              <Badge variant={isGithubConnected ? "verified" : "neutral"} dot>
                {isGithubConnected ? "Connected" : "Not Connected"}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#292929] bg-[#111111] p-4">
              <div>
                <p className="text-sm font-medium text-[#F5F3EE]">
                  {githubUsername
                    ? `@${githubUsername}`
                    : isGithubConnected
                      ? "GitHub account connected"
                      : "No GitHub account connected"}
                </p>
                <p className="text-xs text-[#8E8C86]">
                  {isGithubConnected
                    ? "Read-only access to your repositories and languages"
                    : initialUser.githubNeedsReconnect
                      ? "Your previous GitHub authorization needs to be reconnected."
                      : githubOAuthEnabled
                        ? "Connect with GitHub to analyze your projects automatically"
                        : "GitHub auto-import isn't enabled here yet — add project links in Onboarding"}
                </p>
              </div>

              {isGithubConnected ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={syncingGithub || isDemo}
                    onClick={handleGithubSync}
                  >
                    <RefreshCw
                      className={cn(
                        "h-3.5 w-3.5",
                        syncingGithub && "animate-spin"
                      )}
                      strokeWidth={1.6}
                    />
                    <span>
                      {isDemo
                        ? "Locked in Demo"
                        : isSyncInProgress(syncRecords.github.state)
                          ? getSyncStateLabel(syncRecords.github.state)
                          : "Sync Now"}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={syncingGithub || isDemo}
                    onClick={() => setConfirmDisconnectOpen(true)}
                  >
                    {isDemo ? "Locked" : "Disconnect"}
                  </Button>
                </div>
              ) : githubOAuthEnabled ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={syncingGithub || isDemo}
                  onClick={() =>
                    signIn("github", {
                      callbackUrl: "/settings?github=connected",
                    })
                  }
                >
                  <BrandIcon name="github" size={14} />
                  <span>Connect GitHub</span>
                </Button>
              ) : (
                <Badge variant="neutral">Unavailable</Badge>
              )}
            </div>

            {!isDemo && githubOAuthEnabled && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#292929] bg-[#111111] px-4 py-3 text-xs text-[#999999]">
                <input
                  type="checkbox"
                  checked={githubPrivateCodeConsent}
                  disabled={savingConsent}
                  onChange={(e) => handleToggleGithubConsent(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 rounded border-[#292929] bg-[#171717] accent-[#C6B99F]"
                />
                <span>
                  Allow AI to inspect short code snippets from private
                  repositories (excluding `.env` and secret files). Keep
                  unchecked for metadata-only sync.
                </span>
              </label>
            )}

            <IntegrationSyncBanner
              record={syncRecords.github}
              onRetry={handleGithubSync}
              retryDisabled={isDemo}
            />
          </Card>

          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#111111] text-[#C6B99F]">
                  <FileText className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                    Resume
                  </h2>
                  <p className="text-xs text-[#8E8C86]">
                    Keep your Digital Twin updated with your latest resume
                  </p>
                </div>
              </div>
              <Badge variant="code">PDF / DOCX</Badge>
            </div>

            <input
              ref={resumeInputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                e.target.value = "";
                void handleResumeUpload(chosen);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#292929] bg-[#111111] p-4">
              <div>
                <p className="text-sm font-medium text-[#F5F3EE]">
                  {resumeFileName || "No resume uploaded yet"}
                </p>
                <p className="text-xs text-[#8E8C86]">
                  PDF or DOCX format, up to 4MB
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={uploadingResume}
                onClick={() => resumeInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>
                  {uploadingResume
                    ? getSyncStateLabel(syncRecords.resume.state)
                    : resumeFileName
                      ? "Replace Resume"
                      : "Upload Resume"}
                </span>
              </Button>
            </div>

            <IntegrationSyncBanner
              record={syncRecords.resume}
              onRetry={() => {
                if (lastResumeFileRef.current) {
                  void handleResumeUpload(lastResumeFileRef.current);
                } else {
                  resumeInputRef.current?.click();
                }
              }}
            />
          </Card>
        </motion.div>
      )}

      {/* Privacy, Notifications, Appearance & Data Controls */}
      {showPreferences && (
        <motion.div
          variants={staggerItem}
          className="grid grid-cols-1 gap-6 lg:grid-cols-3"
        >
          {/* Notifications */}
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#111111] text-[#C6B99F]">
                <Bell className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Notifications
                </h2>
                <p className="text-xs text-[#8E8C86]">Alerts &amp; digests</p>
              </div>
            </div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#F5F3EE]">Assessment Reminders</p>
                  <p className="text-xs text-[#8E8C86]">
                    Weekly calibration nudges
                  </p>
                </div>
                <ToggleSwitch
                  checked={notifyAssessments}
                  label="Toggle assessment reminders"
                  onChange={(next) => {
                    setNotifyAssessments(next);
                    patchSettings(
                      { notifyAssessments: next },
                      "Notification preferences updated."
                    );
                  }}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#F5F3EE]">Twin Updates</p>
                  <p className="text-xs text-[#8E8C86]">
                    Score &amp; benchmark shifts
                  </p>
                </div>
                <ToggleSwitch
                  checked={notifyTwinUpdates}
                  label="Toggle Twin update alerts"
                  onChange={(next) => {
                    setNotifyTwinUpdates(next);
                    patchSettings(
                      { notifyTwinUpdates: next },
                      "Notification preferences updated."
                    );
                  }}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#F5F3EE]">Recruiter Inquiries</p>
                  <p className="text-xs text-[#8E8C86]">
                    Direct Twin match requests
                  </p>
                </div>
                <ToggleSwitch
                  checked={notifyRecruiters}
                  label="Toggle recruiter inquiry alerts"
                  onChange={(next) => {
                    setNotifyRecruiters(next);
                    patchSettings(
                      { notifyRecruiters: next },
                      "Notification preferences updated."
                    );
                  }}
                />
              </div>
            </div>
          </Card>

          {/* Privacy Settings */}
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#111111] text-[#C6B99F]">
                <Lock className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Privacy Settings
                </h2>
                <p className="text-xs text-[#8E8C86]">
                  Twin visibility &amp; sharing
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#292929] bg-[#111111] p-3.5">
              <div>
                <p className="text-sm font-medium text-[#F5F3EE]">
                  Public Twin Profile
                </p>
                <p className="text-xs text-[#8E8C86]">
                  Allow peers &amp; recruiters to view verified Twin
                </p>
              </div>
              <ToggleSwitch
                checked={isPublic}
                label="Toggle public Twin profile"
                onChange={(next) => {
                  if (isDemo) {
                    setErrorMessage(
                      "Public handle visibility is locked on the Judge Demo account."
                    );
                    return;
                  }
                  setIsPublic(next);
                  patchSettings(
                    { isPublic: next },
                    `Public Twin profile ${next ? "enabled" : "hidden"}.`
                  );
                }}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#999999]">
                Public Handle
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  disabled={isDemo}
                  value={publicHandle}
                  onChange={(e) => setPublicHandle(e.target.value)}
                  className="h-9 flex-1 rounded-md border border-[#292929] bg-[#111111] px-3 text-xs text-[#F5F3EE] disabled:opacity-60 focus:border-[#C6B99F] focus:outline-none"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={saving || isDemo}
                  onClick={() =>
                    patchSettings({ publicHandle }, "Public handle saved.")
                  }
                >
                  Save
                </Button>
              </div>

              <div className="flex items-center justify-between rounded-md border border-[#292929] bg-[#111111] px-3 py-2 text-xs text-[#999999]">
                <span className="truncate">{publicPath}</span>
                <button
                  type="button"
                  onClick={handleCopyPublicUrl}
                  className="inline-flex items-center gap-1 text-[#C6B99F] hover:text-[#F5F3EE]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </Card>

          {/* Appearance & Data */}
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#111111] text-[#C6B99F]">
                <Palette className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Appearance &amp; Data
                </h2>
                <p className="text-xs text-[#8E8C86]">
                  Theme &amp; analytics export
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#292929] bg-[#111111] p-3.5">
              <div className="flex items-center gap-2.5">
                <Moon className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                <div>
                  <p className="text-sm font-medium text-[#F5F3EE]">
                    Editorial Dark Theme
                  </p>
                  <p className="text-xs text-[#8E8C86]">
                    High-contrast charcoal workspace
                  </p>
                </div>
              </div>
              <Badge variant="champagne">Default</Badge>
            </div>

            <div>
              <p className="text-xs font-medium text-[#999999]">
                Saved Highlight Preference
              </p>
              <div className="mt-2.5 flex items-center gap-3">
                {ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.hex}
                    type="button"
                    aria-label={`Select ${opt.label} accent`}
                    onClick={() => {
                      setAccentColor(opt.hex);
                      patchSettings(
                        { accentColor: opt.hex },
                        `Highlight preference saved (${opt.label}).`
                      );
                    }}
                    className={cn(
                      "h-7 w-7 rounded-md border transition-transform hover:scale-105",
                      accentColor === opt.hex
                        ? "border-[#F5F3EE] ring-2 ring-[#C6B99F]/40"
                        : "border-[#292929]"
                    )}
                    style={{ backgroundColor: opt.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="border-t border-[#292929] pt-3">
              <Link
                href="/analytics"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "sm" }),
                  "w-full"
                )}
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Export Analytics JSON</span>
              </Link>
            </div>

            <p className="text-[11px] text-[#8E8C86]">
              Capabl scores are AI-assisted evaluations based on your work — not
              formal degrees or official certifications.
            </p>
          </Card>
        </motion.div>
      )}

      <ConfirmActionDialog
        open={confirmDisconnectOpen}
        onOpenChange={setConfirmDisconnectOpen}
        tone="destructive"
        title="Disconnect GitHub account?"
        description="This removes your GitHub OAuth connection and clears synced repository artifacts from your Digital Twin profile."
        confirmLabel="Disconnect & Revoke"
        busy={disconnectingGithub}
        busyLabel="Disconnecting..."
        onConfirm={handleGithubDisconnect}
      />

      <ConfirmActionDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        tone="warning"
        title="Reset your demo workspace?"
        description="This will permanently clear all progress, uploaded files, submissions, and AI feedback from this private demo workspace."
        confirmLabel="Reset Everything"
        busy={resettingDemo}
        busyLabel="Resetting..."
        onConfirm={handleDemoReset}
      />
    </motion.div>
  );
}

function ToggleSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150",
        checked
          ? "border-[#C6B99F] bg-[#C6B99F]"
          : "border-[#292929] bg-[#1D1D1D]"
      )}
    >
      <span
        className={cn(
          "inline-block h-3.5 w-3.5 transform rounded-full transition-transform duration-150",
          checked
            ? "translate-x-4 bg-[#0B0B0B]"
            : "translate-x-0.5 bg-[#999999]"
        )}
      />
    </button>
  );
}
