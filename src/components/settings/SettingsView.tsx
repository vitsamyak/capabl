"use client";

import { useRef, useState } from "react";
import { signIn } from "next-auth/react";
import {
  Bell,
  Check,
  Copy,
  FileText,
  GitBranch,
  KeyRound,
  Lock,
  Moon,
  Palette,
  RefreshCw,
  ShieldCheck,
  Upload,
  User as UserIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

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
  githubUsername: string | null;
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
}: {
  initialUser: SettingsUser;
  githubOAuthEnabled?: boolean;
}) {
  const resumeInputRef = useRef<HTMLInputElement | null>(null);
  const [filter, setFilter] = useState<CategoryFilter>("all");
  const [githubUsername, setGithubUsername] = useState<string | null>(
    initialUser.githubUsername
  );
  const [resumeFileName, setResumeFileName] = useState<string | null>(
    initialUser.resumeFileName
  );
  const [syncingGithub, setSyncingGithub] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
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
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);

  async function handleDemoReset() {
    setResettingDemo(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(data.error || "Unable to reset Judge Demo data.");
      } else {
        setConfirmResetOpen(false);
        setStatusMessage("Judge Demo data restored cleanly.");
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
        setErrorMessage(data.error || "Failed to save settings.");
      } else {
        setStatusMessage(successText);
      }
    } catch {
      setErrorMessage("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  const showProfile = filter === "all" || filter === "profile";
  const showIntegrations = filter === "all" || filter === "integrations";
  const showPreferences = filter === "all" || filter === "preferences";

  const publicUrl = `capabl.ai/twin/${publicHandle || "member"}`;

  async function handleCopyPublicUrl() {
    navigator.clipboard?.writeText(`https://${publicUrl}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleGithubSync() {
    setSyncingGithub(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/integrations/github", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(data.error || "Unable to sync GitHub repositories.");
        return;
      }
      if (data.githubUsername) setGithubUsername(data.githubUsername);
      setStatusMessage(
        `Synced ${data.syncedCount ?? 0} GitHub repositories into your Digital Twin.`
      );
    } catch {
      setErrorMessage("Network error while syncing GitHub.");
    } finally {
      setSyncingGithub(false);
    }
  }

  async function handleGithubDisconnect() {
    setSyncingGithub(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/integrations/github", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(data.error || "Unable to disconnect GitHub.");
        return;
      }
      setGithubUsername(null);
      setStatusMessage("GitHub account disconnected and repo artifacts removed.");
    } catch {
      setErrorMessage("Network error while disconnecting GitHub.");
    } finally {
      setSyncingGithub(false);
    }
  }

  async function handleResumeUpload(file: File | undefined) {
    if (!file) return;
    setUploadingResume(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/evidence/resume", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(
          data.error || "Upload a valid PDF or DOCX resume under 10MB."
        );
        return;
      }
      setResumeFileName(data.resumeFileName ?? file.name);
      setStatusMessage(
        `Resume "${data.resumeFileName ?? file.name}" parsed and stored.`
      );
    } catch {
      setErrorMessage("Upload a valid PDF or DOCX resume under 10MB.");
    } finally {
      setUploadingResume(false);
    }
  }

  return (
    <div className="animate-fade-slide-up space-y-6">
      {/* Header & Filter Bar */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F5F3EE]">
            Settings
          </h1>
          <p className="mt-1 text-sm text-[#999999]">
            Manage your personal profile, connected accounts, privacy, and
            Capabl preferences.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-md border border-[#292929] bg-[#171717] p-1">
          {(
            [
              { id: "all", label: "All" },
              { id: "profile", label: "Profile & Account" },
              { id: "integrations", label: "Integrations" },
              { id: "preferences", label: "Preferences" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                "rounded px-3.5 py-1.5 text-xs font-medium transition-colors duration-150",
                filter === item.id
                  ? "bg-[#C6B99F] text-[#0B0B0B]"
                  : "text-[#999999] hover:text-[#F5F3EE]"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {isDemo && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#C6B99F]/35 bg-[#171717] px-4 py-3 text-xs">
          <div>
            <p className="font-semibold text-[#C6B99F]">
              Judge Demo Mode Protection Active
            </p>
            <p className="text-[#999999]">
              Identity, email, password, 2FA, public visibility, and external
              OAuth linking are locked. You can still explore target role
              calibration or reset the shared workspace.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setConfirmResetOpen(true)}
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Reset Demo Data</span>
          </Button>
        </div>
      )}

      {confirmResetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="rounded-lg border border-[#C6B99F]/40 bg-[#171717] p-4 text-xs"
        >
          <p className="font-semibold text-[#F5F3EE]">
            Confirm Reset of Shared Judge Demo Workspace?
          </p>
          <p className="mt-1 text-[#999999]">
            Restores Jordan Mercer&apos;s seeded Twin, evidence, coding/workplace
            runs, interviews, and roadmap without affecting any real accounts.
          </p>
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={resettingDemo}
              onClick={() => setConfirmResetOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={resettingDemo}
              onClick={handleDemoReset}
            >
              {resettingDemo ? "Resetting..." : "Confirm Reset"}
            </Button>
          </div>
        </div>
      )}

      {statusMessage && (
        <div className="rounded-md border border-[#91A58C]/40 bg-[#91A58C]/10 px-4 py-3 text-xs font-medium text-[#91A58C]">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 px-4 py-3 text-xs font-medium text-[#C77D75]"
        >
          {errorMessage}
        </div>
      )}

      {/* Profile & Account Row */}
      {showProfile && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Personal Profile */}
          <section className="space-y-5 rounded-lg border border-[#292929] bg-[#171717] p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <UserIcon className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                    Personal Profile
                  </h2>
                  <p className="text-xs text-[#999999]">
                    Your Capabl identity and target career trajectory
                  </p>
                </div>
              </div>

              <Button
                type="button"
                size="sm"
                disabled={saving}
                onClick={() =>
                  patchSettings(
                    isDemo ? { targetRole } : { name, targetRole, bio },
                    isDemo
                      ? "Target role saved for demo exploration."
                      : "Personal profile saved."
                  )
                }
              >
                Save Profile
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#999999]">
                  Full Name
                </label>
                <input
                  type="text"
                  disabled={isDemo}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] disabled:opacity-60 focus:border-[#C6B99F] focus:outline-none"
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
                disabled={isDemo}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your engineering focus, systems experience, and target impact..."
                className="mt-1.5 w-full rounded-md border border-[#292929] bg-[#111111] p-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] disabled:opacity-60 focus:border-[#C6B99F] focus:outline-none"
              />
            </div>
          </section>

          {/* Account Settings */}
          <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6 lg:col-span-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Account Settings
                </h2>
                <p className="text-xs text-[#999999]">
                  Credentials &amp; security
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
                className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#707070]"
              />
            </div>

            <div className="rounded-md border border-[#292929] bg-[#1D1D1D] p-4">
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
                    <p className="text-xs text-[#999999]">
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
                    className="h-9 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                  />
                  <input
                    type="password"
                    placeholder="New password (min 8 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-9 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={saving}
                    onClick={() => {
                      patchSettings(
                        { currentPassword, newPassword },
                        "Password updated."
                      );
                      setCurrentPassword("");
                      setNewPassword("");
                      setShowPasswordForm(false);
                    }}
                  >
                    Save Password
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-md border border-[#292929] bg-[#1D1D1D] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#F5F3EE]">
                    Two-Factor Auth (2FA)
                  </p>
                  <p className="text-xs text-[#999999]">
                    {twoFactorEnabled
                      ? "Verified TOTP active on account"
                      : "Not enabled — authenticator verification required"}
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
                <div className="space-y-3 rounded-md border border-[#292929] bg-[#111111] p-4">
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
                      <p className="text-[11px] uppercase tracking-wider text-[#707070]">
                        Manual Setup Key
                      </p>
                      <code className="block break-all rounded border border-[#292929] bg-[#171717] px-2.5 py-2 font-mono text-xs text-[#C6B99F]">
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
                      className="h-9 flex-1 rounded-md border border-[#292929] bg-[#171717] px-3 font-mono text-sm tracking-widest text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={twoFactorBusy || twoFactorVerifyCode.trim().length < 6}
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
                <div className="space-y-2 rounded-md border border-[#C6B99F]/40 bg-[#111111] p-4">
                  <p className="text-xs font-semibold text-[#C6B99F]">
                    Save your one-time recovery codes now (shown only once):
                  </p>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs text-[#F5F3EE] sm:grid-cols-4">
                    {recoveryCodes.map((code) => (
                      <div
                        key={code}
                        className="rounded border border-[#292929] bg-[#171717] px-2 py-1.5 text-center"
                      >
                        {code}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showDisable2faForm && twoFactorEnabled && (
                <div className="space-y-3 rounded-md border border-[#292929] bg-[#111111] p-4">
                  <p className="text-xs text-[#999999]">
                    Confirm your password and a valid authenticator or recovery
                    code to disable 2FA:
                  </p>
                  <input
                    type="password"
                    value={disable2faPassword}
                    onChange={(e) => setDisable2faPassword(e.target.value)}
                    placeholder="Current password"
                    className="h-9 w-full rounded-md border border-[#292929] bg-[#171717] px-3 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                  />
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={disable2faCode}
                      onChange={(e) => setDisable2faCode(e.target.value)}
                      placeholder="6-digit TOTP or recovery code"
                      className="h-9 flex-1 rounded-md border border-[#292929] bg-[#171717] px-3 font-mono text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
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
          </section>
        </div>
      )}

      {/* Integrations Row */}
      {showIntegrations && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <GitBranch className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                    Connected GitHub Account
                  </h2>
                  <p className="text-xs text-[#999999]">
                    Sync repositories &amp; commit telemetry to your Digital
                    Twin
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "rounded border border-[#292929] bg-[#1D1D1D] px-2.5 py-1 text-[11px] font-medium",
                  githubUsername ? "text-[#91A58C]" : "text-[#999999]"
                )}
              >
                {githubUsername ? "Synced" : "Not Connected"}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#292929] bg-[#1D1D1D] p-4">
              <div>
                <p className="text-sm font-medium text-[#F5F3EE]">
                  {githubUsername
                    ? `@${githubUsername}`
                    : "No GitHub account connected"}
                </p>
                <p className="text-xs text-[#999999]">
                  {githubUsername
                    ? "Read-only public repository & language sync enabled"
                    : githubOAuthEnabled
                      ? "Connect via GitHub OAuth to index repositories"
                      : "Set GITHUB_CLIENT_ID & GITHUB_CLIENT_SECRET in .env to enable OAuth"}
                </p>
              </div>

              {githubUsername ? (
                <div className="flex items-center gap-2">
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
                        ? "Sample Synced"
                        : syncingGithub
                          ? "Syncing..."
                          : "Resync Now"}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={syncingGithub || isDemo}
                    onClick={handleGithubDisconnect}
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
                  onClick={() => signIn("github", { callbackUrl: "/settings" })}
                >
                  <GitBranch className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>Connect GitHub</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={syncingGithub}
                  onClick={handleGithubSync}
                >
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>Check Sync</span>
                </Button>
              )}
            </div>
          </section>

          <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <FileText className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                    Resume Management
                  </h2>
                  <p className="text-xs text-[#999999]">
                    Keep your experience graph calibrated with your latest CV
                  </p>
                </div>
              </div>
              <span className="rounded border border-[#292929] bg-[#1D1D1D] px-2.5 py-1 text-[11px] font-medium text-[#999999]">
                PDF / DOCX
              </span>
            </div>

            <input
              ref={resumeInputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => handleResumeUpload(e.target.files?.[0])}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#292929] bg-[#1D1D1D] p-4">
              <div>
                <p className="text-sm font-medium text-[#F5F3EE]">
                  {resumeFileName || "No resume uploaded yet"}
                </p>
                <p className="text-xs text-[#999999]">
                  Max file size 10MB (PDF or DOCX) • Magic-byte validated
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
                    ? "Parsing..."
                    : resumeFileName
                      ? "Replace Resume"
                      : "Upload Resume"}
                </span>
              </Button>
            </div>
          </section>
        </div>
      )}

      {/* Preferences Row */}
      {showPreferences && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Notifications */}
          <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                <Bell className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Notifications
                </h2>
                <p className="text-xs text-[#999999]">Alerts &amp; digests</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#F5F3EE]">Assessment Reminders</p>
                  <p className="text-xs text-[#707070]">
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
                  <p className="text-xs text-[#707070]">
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
                  <p className="text-xs text-[#707070]">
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
          </section>

          {/* Privacy Settings */}
          <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                <Lock className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Privacy Settings
                </h2>
                <p className="text-xs text-[#999999]">
                  Twin visibility &amp; sharing
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border border-[#292929] bg-[#1D1D1D] p-3.5">
              <div>
                <p className="text-sm font-medium text-[#F5F3EE]">
                  Public Twin Profile
                </p>
                <p className="text-xs text-[#999999]">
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
                <span className="truncate">{publicUrl}</span>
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
          </section>

          {/* Appearance */}
          <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                <Palette className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Appearance
                </h2>
                <p className="text-xs text-[#999999]">
                  Theme &amp; accent color
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border border-[#292929] bg-[#1D1D1D] p-3.5">
              <div className="flex items-center gap-2.5">
                <Moon className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                <div>
                  <p className="text-sm font-medium text-[#F5F3EE]">
                    Dark Mode
                  </p>
                  <p className="text-xs text-[#999999]">
                    Monochrome enterprise canvas
                  </p>
                </div>
              </div>
              <span className="rounded border border-[#292929] bg-[#171717] px-2.5 py-0.5 text-[11px] font-medium text-[#C6B99F]">
                Active
              </span>
            </div>

            <div>
              <p className="text-xs font-medium text-[#999999]">Accent Color</p>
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
                        `Accent color set to ${opt.label}.`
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

            <p className="border-t border-[#292929] pt-3 text-[11px] text-[#707070]">
              Capabl evaluations are AI-assisted, evidence-backed assessments —
              not formally accredited certifications.
            </p>
          </section>
        </div>
      )}
    </div>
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
