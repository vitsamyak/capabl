"use client";

import { useState } from "react";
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
  User as UserIcon,
} from "lucide-react";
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
  githubUsername: string | null;
  resumeFileName: string | null;
}

type CategoryFilter = "all" | "profile" | "integrations" | "preferences";

const ACCENT_OPTIONS = [
  { hex: "#4055ff", label: "Cobalt" },
  { hex: "#bcc2ff", label: "Periwinkle" },
  { hex: "#ffb59a", label: "Amber" },
] as const;

export function SettingsView({ initialUser }: { initialUser: SettingsUser }) {
  const [filter, setFilter] = useState<CategoryFilter>("all");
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
    initialUser.accentColor || "#4055ff"
  );

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function patchSettings(payload: Record<string, unknown>, successText: string) {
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

  function handleCopyPublicUrl() {
    navigator.clipboard?.writeText(`https://${publicUrl}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">
            Settings
          </h1>
          <p className="mt-1 text-sm text-[#929292]">
            Manage your personal profile, connected accounts, privacy, and
            Capabl preferences.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-full border border-white/[0.08] bg-[#151515] p-1">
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
                "rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-150",
                filter === item.id
                  ? "bg-[#4055ff] text-white"
                  : "text-[#929292] hover:text-white"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-[#22c55e]/30 bg-[#22c55e]/10 px-4 py-3 text-xs font-medium text-[#22c55e]">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[#ef4444]/30 bg-[#93000a]/40 px-4 py-3 text-xs font-medium text-[#ffb4ab]"
        >
          {errorMessage}
        </div>
      )}

      {/* Profile & Account Row */}
      {showProfile && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Personal Profile */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1b1b1b] text-[#bcc2ff]">
                  <UserIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    Personal Profile
                  </h2>
                  <p className="text-xs text-[#929292]">
                    Your Capabl identity and target career trajectory
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  patchSettings(
                    { name, targetRole, bio },
                    "Personal profile saved."
                  )
                }
                className="primary-glow rounded-full bg-[#4055ff] px-4 py-2 font-display text-xs font-semibold text-white disabled:opacity-60"
              >
                Save Profile
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#c5c5d9]">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-white/[0.08] bg-[#1b1b1b] px-3 text-sm text-white focus:border-[#4055ff] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#c5c5d9]">
                  Target Role
                </label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-white/[0.08] bg-[#1b1b1b] px-3 text-sm text-white focus:border-[#4055ff] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#c5c5d9]">
                Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your engineering focus, systems experience, and target impact..."
                className="mt-1.5 w-full rounded-lg border border-white/[0.08] bg-[#1b1b1b] p-3 text-sm text-white placeholder:text-[#6f6f7e] focus:border-[#4055ff] focus:outline-none"
              />
            </div>
          </section>

          {/* Account Settings */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1b1b1b] text-[#bcc2ff]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Account Settings
                </h2>
                <p className="text-xs text-[#929292]">
                  Credentials &amp; security
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#c5c5d9]">
                Email Address
              </label>
              <input
                type="email"
                readOnly
                value={initialUser.email}
                className="mt-1.5 h-10 w-full rounded-lg border border-white/[0.08] bg-[#111111] px-3 text-sm text-[#929292]"
              />
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#1b1b1b] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <KeyRound className="h-4 w-4 text-[#bcc2ff]" />
                  <div>
                    <p className="text-sm font-medium text-white">Password</p>
                    <p className="text-xs text-[#929292]">
                      Update account credentials
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPasswordForm((prev) => !prev)}
                  className="rounded-full border border-white/[0.08] bg-[#151515] px-3 py-1 text-xs font-medium text-white hover:border-white/20"
                >
                  {showPasswordForm ? "Cancel" : "Update"}
                </button>
              </div>

              {showPasswordForm && (
                <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-3">
                  <input
                    type="password"
                    placeholder="Current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#111111] px-3 text-xs text-white focus:border-[#4055ff] focus:outline-none"
                  />
                  <input
                    type="password"
                    placeholder="New password (min 8 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#111111] px-3 text-xs text-white focus:border-[#4055ff] focus:outline-none"
                  />
                  <button
                    type="button"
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
                    className="rounded-full bg-[#4055ff] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    Save Password
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#1b1b1b] p-4">
              <div>
                <p className="text-sm font-medium text-white">
                  Two-Factor Auth (2FA)
                </p>
                <p className="text-xs text-[#929292]">
                  {twoFactorEnabled ? "Enabled on account" : "Not enabled"}
                </p>
              </div>
              <ToggleSwitch
                checked={twoFactorEnabled}
                label="Toggle two-factor authentication"
                onChange={(next) => {
                  setTwoFactorEnabled(next);
                  patchSettings(
                    { twoFactorEnabled: next },
                    `2FA preference ${next ? "enabled" : "disabled"}.`
                  );
                }}
              />
            </div>
          </section>
        </div>
      )}

      {/* Integrations Row */}
      {showIntegrations && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1b1b1b] text-[#bcc2ff]">
                  <GitBranch className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    Connected GitHub Account
                  </h2>
                  <p className="text-xs text-[#929292]">
                    Sync repositories &amp; commit telemetry to your Digital
                    Twin
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#1b1b1b] px-2.5 py-1 text-[11px] font-medium text-[#c5c5d9]">
                {initialUser.githubUsername ? "Synced" : "Phase 2 Ready"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#1b1b1b] p-4">
              <div>
                <p className="text-sm font-medium text-white">
                  {initialUser.githubUsername
                    ? `@${initialUser.githubUsername}`
                    : "No GitHub account connected"}
                </p>
                <p className="text-xs text-[#929292]">
                  GitHub OAuth ingestion activates in Phase 2
                </p>
              </div>
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#151515] px-3.5 py-1.5 text-xs font-medium text-[#929292] opacity-70"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Connect in Phase 2</span>
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1b1b1b] text-[#bcc2ff]">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    Resume Management
                  </h2>
                  <p className="text-xs text-[#929292]">
                    Keep your experience graph calibrated with your latest CV
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#1b1b1b] px-2.5 py-1 text-[11px] font-medium text-[#c5c5d9]">
                PDF / DOCX
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#1b1b1b] p-4">
              <div>
                <p className="text-sm font-medium text-white">
                  {initialUser.resumeFileName || "No resume uploaded yet"}
                </p>
                <p className="text-xs text-[#929292]">
                  Max file size 10MB (PDF, DOCX) — enabled in Phase 2
                </p>
              </div>
              <button
                type="button"
                disabled
                className="rounded-full border border-white/[0.08] bg-[#151515] px-3.5 py-1.5 text-xs font-medium text-[#929292] opacity-70"
              >
                Upload in Phase 2
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Preferences Row */}
      {showPreferences && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Notifications */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1b1b1b] text-[#bcc2ff]">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Notifications
                </h2>
                <p className="text-xs text-[#929292]">Alerts &amp; digests</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white">Assessment Reminders</p>
                  <p className="text-xs text-[#929292]">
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
                  <p className="text-sm text-white">Twin Updates</p>
                  <p className="text-xs text-[#929292]">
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
                  <p className="text-sm text-white">Recruiter Inquiries</p>
                  <p className="text-xs text-[#929292]">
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
          <section className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1b1b1b] text-[#bcc2ff]">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Privacy Settings
                </h2>
                <p className="text-xs text-[#929292]">
                  Twin visibility &amp; sharing
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#1b1b1b] p-3.5">
              <div>
                <p className="text-sm font-medium text-white">
                  Public Twin Profile
                </p>
                <p className="text-xs text-[#929292]">
                  Allow peers &amp; recruiters to view verified Twin
                </p>
              </div>
              <ToggleSwitch
                checked={isPublic}
                label="Toggle public Twin profile"
                onChange={(next) => {
                  setIsPublic(next);
                  patchSettings(
                    { isPublic: next },
                    `Public Twin profile ${next ? "enabled" : "hidden"}.`
                  );
                }}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#c5c5d9]">
                Public Handle
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={publicHandle}
                  onChange={(e) => setPublicHandle(e.target.value)}
                  className="h-9 flex-1 rounded-lg border border-white/[0.08] bg-[#1b1b1b] px-3 text-xs text-white focus:border-[#4055ff] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    patchSettings({ publicHandle }, "Public handle saved.")
                  }
                  className="rounded-lg border border-white/[0.08] bg-[#1b1b1b] px-3 text-xs font-medium text-white hover:border-white/20"
                >
                  Save
                </button>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#111111] px-3 py-2 text-xs text-[#c5c5d9]">
                <span className="truncate">{publicUrl}</span>
                <button
                  type="button"
                  onClick={handleCopyPublicUrl}
                  className="inline-flex items-center gap-1 text-[#bcc2ff] hover:text-white"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* Appearance */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1b1b1b] text-[#bcc2ff]">
                <Palette className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Appearance
                </h2>
                <p className="text-xs text-[#929292]">
                  Theme &amp; accent color
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#1b1b1b] p-3.5">
              <div className="flex items-center gap-2.5">
                <Moon className="h-4 w-4 text-[#bcc2ff]" />
                <div>
                  <p className="text-sm font-medium text-white">Dark Mode</p>
                  <p className="text-xs text-[#929292]">
                    Obsidian high-contrast
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#4055ff]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#bcc2ff]">
                Active
              </span>
            </div>

            <div>
              <p className="text-xs font-medium text-[#c5c5d9]">Accent Color</p>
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
                      "h-8 w-8 rounded-full border-2 transition-transform hover:scale-105",
                      accentColor === opt.hex
                        ? "border-white ring-2 ring-[#4055ff]/60"
                        : "border-white/20"
                    )}
                    style={{ backgroundColor: opt.hex }}
                  />
                ))}
              </div>
            </div>

            <p className="border-t border-white/[0.06] pt-3 text-[11px] text-[#8f8fa2]">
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
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150",
        checked ? "bg-[#4055ff]" : "bg-[#353534]"
      )}
    >
      <span
        className={cn(
          "inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-150",
          checked ? "translate-x-6" : "translate-x-1"
        )}
      />
    </button>
  );
}
