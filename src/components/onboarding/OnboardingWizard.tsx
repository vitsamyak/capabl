"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BrainCircuit,
  Check,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileText,
  FolderGit2,
  GitBranch,
  GraduationCap,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  User as UserIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";

export interface OnboardingUserData {
  id: string;
  name: string | null;
  email: string;
  location: string | null;
  headline: string | null;
  educationInstitution: string | null;
  educationDegree: string | null;
  graduationYear: string | null;
  targetRole: string | null;
  selectedSkills: string[];
  onboardingStep: number;
  onboardingCompleted: boolean;
  githubUsername: string | null;
  githubConnectedAt: string | null;
  resumeFileName: string | null;
  resumeParsedAt: string | null;
}

export interface EvidenceArtifactItem {
  id: string;
  type: string;
  title: string;
  subtitle: string | null;
  sourceUrl: string | null;
  metadata: Record<string, unknown> | null;
  verified: boolean;
  createdAt: string;
}

interface OnboardingWizardProps {
  initialUser: OnboardingUserData;
  initialArtifacts: EvidenceArtifactItem[];
  githubOAuthEnabled: boolean;
  isDemo?: boolean;
}

const STEPS = [
  { step: 1, title: "Personal Information", shortTitle: "Personal Info" },
  { step: 2, title: "Education Details", shortTitle: "Education" },
  { step: 3, title: "Target Career Role", shortTitle: "Target Role" },
  { step: 4, title: "Technical Skills", shortTitle: "Tech Skills" },
  { step: 5, title: "Resume Upload", shortTitle: "Resume" },
  { step: 6, title: "GitHub Connection", shortTitle: "GitHub" },
  { step: 7, title: "Projects & Certificates", shortTitle: "Evidence" },
  { step: 8, title: "Generate Digital Twin", shortTitle: "Synthesize" },
] as const;

const TARGET_ROLE_OPTIONS = [
  {
    title: "Senior Full-Stack Engineer",
    stack: "TypeScript, React, Next.js, PostgreSQL",
    icon: Code2,
  },
  {
    title: "AI / ML Systems Engineer",
    stack: "Python, LLM Evaluation, RAG, Vector Systems",
    icon: BrainCircuit,
  },
  {
    title: "Backend & Distributed Systems",
    stack: "Go, Node.js, Microservices, Event Streams",
    icon: Layers,
  },
  {
    title: "Cloud / DevOps Architect",
    stack: "Kubernetes, Terraform, CI/CD, Observability",
    icon: GitBranch,
  },
] as const;

const DEFAULT_SKILL_OPTIONS = [
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "PostgreSQL",
  "Docker",
  "AWS",
  "Go",
  "GraphQL",
  "System Design",
  "Kubernetes",
];

export function OnboardingWizard({
  initialUser,
  initialArtifacts,
  githubOAuthEnabled,
  isDemo = false,
}: OnboardingWizardProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [currentStep, setCurrentStep] = useState<number>(
    Math.min(8, Math.max(1, initialUser.onboardingStep || 1))
  );
  const [name, setName] = useState(initialUser.name || "");
  const [location, setLocation] = useState(initialUser.location || "");
  const [headline, setHeadline] = useState(initialUser.headline || "");
  const [educationInstitution, setEducationInstitution] = useState(
    initialUser.educationInstitution || ""
  );
  const [educationDegree, setEducationDegree] = useState(
    initialUser.educationDegree || ""
  );
  const [graduationYear, setGraduationYear] = useState(
    initialUser.graduationYear || ""
  );
  const [targetRole, setTargetRole] = useState(
    initialUser.targetRole || "Senior Full-Stack Engineer"
  );
  const [selectedSkills, setSelectedSkills] = useState<string[]>(
    initialUser.selectedSkills ?? []
  );
  const [customSkillInput, setCustomSkillInput] = useState("");

  const [artifacts, setArtifacts] =
    useState<EvidenceArtifactItem[]>(initialArtifacts);
  const [resumeFileName, setResumeFileName] = useState<string | null>(
    initialUser.resumeFileName
  );
  const [githubUsername, setGithubUsername] = useState<string | null>(
    initialUser.githubUsername
  );

  // Step 7 Manual Project / Certificate form state
  const [evidenceType, setEvidenceType] = useState<"project" | "certificate">(
    "project"
  );
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceSubtitle, setEvidenceSubtitle] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [evidenceTechInput, setEvidenceTechInput] = useState("");
  const [addingEvidence, setAddingEvidence] = useState(false);

  // Global status / error / loading states
  const [savingDraft, setSavingDraft] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [syncingGithub, setSyncingGithub] = useState(false);
  const [synthesizing, setSynthesizing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const progressPercent = Math.round((currentStep / 8) * 100);
  const resumeArtifacts = artifacts.filter((a) => a.type === "resume");
  const githubArtifacts = artifacts.filter((a) => a.type === "github_repo");
  const projectAndCertArtifacts = artifacts.filter(
    (a) => a.type === "project" || a.type === "certificate"
  );

  function buildDraftPayload(stepToSave: number) {
    return {
      onboardingStep: stepToSave,
      ...(name.trim().length >= 2 ? { name: name.trim() } : {}),
      location: location.trim(),
      headline: headline.trim(),
      educationInstitution: educationInstitution.trim(),
      educationDegree: educationDegree.trim(),
      graduationYear: graduationYear.trim(),
      ...(targetRole.trim().length >= 2
        ? { targetRole: targetRole.trim() }
        : {}),
      selectedSkills,
    };
  }

  async function persistStep(stepToSave: number) {
    setSavingDraft(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/onboarding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildDraftPayload(stepToSave)),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMessage(data.error || "Unable to save onboarding progress.");
        return false;
      }
      return true;
    } catch {
      setErrorMessage("Network error while saving onboarding draft.");
      return false;
    } finally {
      setSavingDraft(false);
    }
  }

  async function goToStep(nextStep: number) {
    const clamped = Math.min(8, Math.max(1, nextStep));
    setStatusMessage(null);
    setCurrentStep(clamped);
    await persistStep(clamped);
  }

  async function handleSaveAndExit() {
    const ok = await persistStep(currentStep);
    if (ok) {
      router.push("/dashboard");
      router.refresh();
    }
  }

  function toggleSkill(skill: string) {
    setSelectedSkills((prev) =>
      prev.includes(skill)
        ? prev.filter((item) => item !== skill)
        : prev.length < 30
          ? [...prev, skill]
          : prev
    );
  }

  function handleAddCustomSkill() {
    const trimmed = customSkillInput.trim();
    if (!trimmed) return;
    if (!selectedSkills.includes(trimmed) && selectedSkills.length < 30) {
      setSelectedSkills((prev) => [...prev, trimmed]);
    }
    setCustomSkillInput("");
  }

  async function handleAddEvidence(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (evidenceTitle.trim().length < 2) {
      setErrorMessage("Enter a project or certificate title.");
      return;
    }

    setAddingEvidence(true);
    try {
      const techStack = evidenceTechInput
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      const res = await fetch("/api/evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: evidenceType,
          title: evidenceTitle.trim(),
          subtitle: evidenceSubtitle.trim(),
          sourceUrl: evidenceUrl.trim(),
          metadata:
            evidenceType === "project"
              ? { techStack }
              : { issuer: evidenceSubtitle.trim() },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to save evidence artifact.");
        return;
      }

      setArtifacts((prev) => [data.artifact, ...prev]);
      setEvidenceTitle("");
      setEvidenceSubtitle("");
      setEvidenceUrl("");
      setEvidenceTechInput("");
      setStatusMessage(
        `${evidenceType === "project" ? "Project" : "Certificate"} artifact added.`
      );
    } catch {
      setErrorMessage("Network error while adding evidence artifact.");
    } finally {
      setAddingEvidence(false);
    }
  }

  async function handleDeleteEvidence(id: string) {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/evidence?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMessage(data.error || "Unable to remove artifact.");
        return;
      }
      setArtifacts((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setErrorMessage("Network error while deleting evidence artifact.");
    }
  }

  async function handleResumeUpload(file: File | undefined) {
    if (!file) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setUploadingResume(true);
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
      if (data.artifact) {
        setArtifacts((prev) => [
          data.artifact,
          ...prev.filter((a) => a.type !== "resume"),
        ]);
      }
      setStatusMessage(
        `Resume "${data.resumeFileName ?? file.name}" parsed and linked to your evidence graph.`
      );
    } catch {
      setErrorMessage("Upload a valid PDF or DOCX resume under 10MB.");
    } finally {
      setUploadingResume(false);
    }
  }

  async function handleGitHubSync() {
    setErrorMessage(null);
    setStatusMessage(null);
    setSyncingGithub(true);
    try {
      const res = await fetch("/api/integrations/github", {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(
          data.error ||
            "GitHub OAuth is not configured in this environment — add your repositories manually or connect once OAuth keys are set."
        );
        return;
      }

      if (data.githubUsername) {
        setGithubUsername(data.githubUsername);
      }
      if (Array.isArray(data.artifacts)) {
        setArtifacts((prev) => [
          ...data.artifacts,
          ...prev.filter((a) => a.type !== "github_repo"),
        ]);
      }
      setStatusMessage("GitHub repositories synced to your Digital Twin.");
    } catch {
      setErrorMessage("Network error while syncing GitHub repositories.");
    } finally {
      setSyncingGithub(false);
    }
  }

  async function handleGitHubDisconnect() {
    setErrorMessage(null);
    setStatusMessage(null);
    setSyncingGithub(true);
    try {
      const res = await fetch("/api/integrations/github", {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMessage(data.error || "Unable to disconnect GitHub.");
        return;
      }
      setGithubUsername(null);
      setArtifacts((prev) => prev.filter((a) => a.type !== "github_repo"));
      setStatusMessage("GitHub account disconnected.");
    } catch {
      setErrorMessage("Network error while disconnecting GitHub.");
    } finally {
      setSyncingGithub(false);
    }
  }

  async function handleSynthesizeTwin() {
    setErrorMessage(null);
    setStatusMessage(null);
    setSynthesizing(true);
    try {
      await persistStep(8);
      const res = await fetch("/api/twin/synthesize", {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(
          data.error ||
            "Twin synthesis endpoint is finalizing in Wave 3 — draft saved."
        );
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMessage("Network error while synthesizing Digital Twin.");
    } finally {
      setSynthesizing(false);
    }
  }

  const allSkillOptions = Array.from(
    new Set([...DEFAULT_SKILL_OPTIONS, ...selectedSkills])
  );

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3EE]">
      {/* Minimal Focused Header */}
      <header className="border-b border-[#292929] bg-[#111111]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#292929] bg-[#171717] font-display text-sm font-semibold text-[#C6B99F]">
                C
              </div>
              <span className="font-display text-base font-semibold tracking-tight text-[#F5F3EE]">
                CAPABL
              </span>
            </Link>
            <span className="rounded border border-[#292929] bg-[#1D1D1D] px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#C6B99F]">
              Onboarding
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden font-mono text-xs tabular-nums text-[#999999] sm:inline-block">
              Step {currentStep} of 8
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={savingDraft}
              onClick={handleSaveAndExit}
            >
              {savingDraft ? "Saving..." : "Save & Exit"}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        {/* 8-Step Progress Card */}
        <section
          aria-label="Onboarding Progress"
          className="rounded-lg border border-[#292929] bg-[#171717] p-5"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium text-[#F5F3EE]">
              Digital Twin Setup
            </span>
            <span className="font-mono text-xs font-medium tabular-nums text-[#C6B99F]">
              {progressPercent}% Complete
            </span>
          </div>

          <ProgressBar
            value={progressPercent}
            tone="champagne"
            className="mb-4"
          />

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {STEPS.map((item) => {
              const isCompleted = item.step < currentStep;
              const isActive = item.step === currentStep;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => goToStep(item.step)}
                  className={cn(
                    "flex flex-col items-start rounded-md border p-2.5 text-left transition-colors duration-150",
                    isActive
                      ? "border-[#C6B99F] bg-[#1D1D1D] text-[#F5F3EE]"
                      : isCompleted
                        ? "border-[#292929] bg-[#1D1D1D] text-[#F5F3EE] hover:border-[#3D3D3D]"
                        : "border-[#292929] bg-[#111111] text-[#707070] hover:border-[#3D3D3D] hover:text-[#999999]"
                  )}
                >
                  <span
                    className={cn(
                      "flex items-center gap-1 font-mono text-[11px] font-medium tabular-nums",
                      isActive
                        ? "text-[#C6B99F]"
                        : isCompleted
                          ? "text-[#91A58C]"
                          : "text-[#707070]"
                    )}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-3 w-3" strokeWidth={1.8} />
                    ) : (
                      <span>{item.step}</span>
                    )}
                  </span>
                  <span className="mt-1 w-full truncate text-xs font-medium">
                    {item.shortTitle}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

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

        {/* Active Step Content */}
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {currentStep === 1 && (
            <section className="space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <UserIcon className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
                    Personal Information
                  </h1>
                  <p className="text-sm text-[#999999]">
                    Establish your baseline Capabl identity and engineering focus.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#999999]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#999999]">
                    Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="San Francisco, CA"
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-[#999999]">
                    Professional Headline
                  </label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Full-Stack Software Engineer & AI Systems Builder"
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>
              </div>
            </section>
          )}

          {currentStep === 2 && (
            <section className="space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <GraduationCap className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
                    Education Details
                  </h1>
                  <p className="text-sm text-[#999999]">
                    Add your academic foundation and technical specialization.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="md:col-span-1">
                  <label className="block text-xs font-medium text-[#999999]">
                    Institution
                  </label>
                  <input
                    type="text"
                    value={educationInstitution}
                    onChange={(e) => setEducationInstitution(e.target.value)}
                    placeholder="Stanford University"
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-xs font-medium text-[#999999]">
                    Degree &amp; Major
                  </label>
                  <input
                    type="text"
                    value={educationDegree}
                    onChange={(e) => setEducationDegree(e.target.value)}
                    placeholder="B.S. Computer Science"
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-xs font-medium text-[#999999]">
                    Graduation Year
                  </label>
                  <input
                    type="text"
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    placeholder="2025"
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 font-mono text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>
              </div>
            </section>
          )}

          {currentStep === 3 && (
            <section className="space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
              <div>
                <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
                  Target Career Role
                </h1>
                <p className="mt-1 text-sm text-[#999999]">
                  Select the primary engineering track Capabl will benchmark
                  your readiness against.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {TARGET_ROLE_OPTIONS.map((role) => {
                  const Icon = role.icon;
                  const active = targetRole === role.title;
                  return (
                    <button
                      key={role.title}
                      type="button"
                      onClick={() => setTargetRole(role.title)}
                      className={cn(
                        "flex flex-col items-start rounded-lg border p-5 text-left transition-colors duration-150",
                        active
                          ? "border-[#C6B99F] bg-[#C6B99F]/10 text-[#F5F3EE]"
                          : "border-[#292929] bg-[#111111] text-[#F5F3EE] hover:border-[#3D3D3D]"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-5 w-5",
                          active ? "text-[#C6B99F]" : "text-[#999999]"
                        )}
                        strokeWidth={1.6}
                      />
                      <span className="mt-3 font-display text-base font-semibold">
                        {role.title}
                      </span>
                      <span className="mt-1 text-xs text-[#999999]">
                        {role.stack}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#999999]">
                  Or specify a custom target role
                </label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                />
              </div>
            </section>
          )}

          {currentStep === 4 && (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="flex flex-col justify-between space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 lg:col-span-7">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
                      Step 4 • Core Stack
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#999999]">
                      {selectedSkills.length} selected
                    </span>
                  </div>
                  <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
                    Select your technical skills
                  </h1>
                  <p className="mt-1 text-sm text-[#999999]">
                    Choose the languages, frameworks, and systems your Digital
                    Twin should verify against your evidence.
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {allSkillOptions.map((skill) => {
                      const active = selectedSkills.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => toggleSkill(skill)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150",
                            active
                              ? "border-[#C6B99F] bg-[#C6B99F]/10 text-[#F5F3EE]"
                              : "border-[#292929] bg-[#111111] text-[#999999] hover:border-[#3D3D3D] hover:text-[#F5F3EE]"
                          )}
                        >
                          {active ? (
                            <Check
                              className="h-3.5 w-3.5 text-[#C6B99F]"
                              strokeWidth={1.8}
                            />
                          ) : (
                            <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                          )}
                          <span>{skill}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <input
                      type="text"
                      value={customSkillInput}
                      onChange={(e) => setCustomSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCustomSkill();
                        }
                      }}
                      placeholder="Add custom skill (e.g. Rust, Terraform)..."
                      className="h-9 flex-1 rounded-md border border-[#292929] bg-[#111111] px-3 text-xs text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleAddCustomSkill}
                    >
                      Add
                    </Button>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-md border border-[#292929] bg-[#1D1D1D] p-4">
                  <Sparkles
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#C6B99F]"
                    strokeWidth={1.6}
                  />
                  <p className="text-xs leading-relaxed text-[#999999]">
                    Capabl cross-references your declared skills against your
                    uploaded resume, GitHub repositories, and verified projects
                    before assigning baseline confidence scores.
                  </p>
                </div>
              </div>

              {/* Quick Preview Cards mirroring Stitch Step 4 Bento */}
              <div className="flex flex-col gap-6 lg:col-span-5">
                <div className="rounded-lg border border-[#292929] bg-[#171717] p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-semibold text-[#F5F3EE]">
                      Resume Evidence
                    </h2>
                    <button
                      type="button"
                      onClick={() => goToStep(5)}
                      className="text-xs font-medium text-[#C6B99F] hover:underline"
                    >
                      {resumeFileName ? "Replace" : "Upload"}
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-[#999999]">
                    {resumeFileName
                      ? `Parsed: ${resumeFileName}`
                      : "PDF or DOCX up to 10MB"}
                  </p>
                </div>

                <div className="rounded-lg border border-[#292929] bg-[#171717] p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-semibold text-[#F5F3EE]">
                      GitHub Connection
                    </h2>
                    <button
                      type="button"
                      onClick={() => goToStep(6)}
                      className="text-xs font-medium text-[#C6B99F] hover:underline"
                    >
                      Manage
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-[#999999]">
                    {githubUsername
                      ? `Connected as @${githubUsername} (${githubArtifacts.length} repos)`
                      : "Connect GitHub or add repositories in Step 6"}
                  </p>
                </div>
              </div>
            </section>
          )}

          {currentStep === 5 && (
            <section className="space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
              <div>
                <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
                  Resume Upload
                </h1>
                <p className="mt-1 text-sm text-[#999999]">
                  Upload your latest PDF or DOCX resume (max 10MB). We extract
                  structured roles, projects, and technical stack evidence.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => handleResumeUpload(e.target.files?.[0])}
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleResumeUpload(e.dataTransfer.files?.[0]);
                }}
                className="cursor-pointer rounded-lg border border-dashed border-[#292929] bg-[#111111] p-10 text-center transition-colors duration-150 hover:border-[#C6B99F]"
              >
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md border border-[#292929] bg-[#171717] text-[#C6B99F]">
                  {uploadingResume ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Upload className="h-5 w-5" strokeWidth={1.6} />
                  )}
                </div>
                <h2 className="mt-4 font-display text-base font-semibold text-[#F5F3EE]">
                  {uploadingResume
                    ? "Validating and parsing resume..."
                    : "Drag & drop your resume or browse files"}
                </h2>
                <p className="mt-1 text-xs text-[#999999]">
                  PDF (`%PDF-`) or DOCX up to 10MB • Magic-byte validated server-side
                </p>
                <div className="mt-5">
                  <Button type="button" variant="secondary" size="sm">
                    Browse Files
                  </Button>
                </div>
              </div>

              {(resumeFileName || resumeArtifacts.length > 0) && (
                <div className="rounded-md border border-[#91A58C]/40 bg-[#1D1D1D] p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <FileText
                        className="h-4 w-4 text-[#91A58C]"
                        strokeWidth={1.6}
                      />
                      <div>
                        <p className="text-sm font-medium text-[#F5F3EE]">
                          {resumeFileName || resumeArtifacts[0]?.title}
                        </p>
                        <p className="text-xs text-[#999999]">
                          {typeof resumeArtifacts[0]?.metadata?.charCount ===
                          "number"
                            ? `${resumeArtifacts[0].metadata.charCount} characters extracted`
                            : "Parsed resume artifact ready for skill extraction"}
                        </p>
                      </div>
                    </div>
                    <span className="rounded border border-[#292929] bg-[#111111] px-2.5 py-1 text-[11px] font-medium text-[#91A58C]">
                      Attached
                    </span>
                  </div>
                </div>
              )}
            </section>
          )}

          {currentStep === 6 && (
            <section className="space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
                    GitHub Connection
                  </h1>
                  <p className="mt-1 text-sm text-[#999999]">
                    Index your public repositories, languages, and commit cadence
                    into your Digital Twin.
                  </p>
                </div>

                {githubUsername ? (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={syncingGithub}
                      onClick={handleGitHubSync}
                    >
                      <RefreshCw
                        className={cn(
                          "h-3.5 w-3.5",
                          syncingGithub && "animate-spin"
                        )}
                        strokeWidth={1.6}
                      />
                      <span>{syncingGithub ? "Syncing..." : "Resync Now"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={syncingGithub}
                      onClick={handleGitHubDisconnect}
                    >
                      Disconnect
                    </Button>
                  </div>
                ) : isDemo ? (
                  <span className="rounded border border-[#292929] bg-[#111111] px-2.5 py-1 text-[11px] font-medium text-[#C6B99F]">
                    Optional • Skippable in Demo
                  </span>
                ) : githubOAuthEnabled ? (
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    disabled={syncingGithub}
                    onClick={() =>
                      signIn("github", { callbackUrl: "/onboarding" })
                    }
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
                    onClick={handleGitHubSync}
                  >
                    <GitBranch className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Check GitHub Connection</span>
                  </Button>
                )}
              </div>

              <div className="rounded-md border border-[#292929] bg-[#111111] p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <GitBranch
                      className="h-4 w-4 text-[#C6B99F]"
                      strokeWidth={1.6}
                    />
                    <div>
                      <p className="text-sm font-medium text-[#F5F3EE]">
                        {githubUsername
                          ? `Connected as @${githubUsername}`
                          : "No GitHub account linked"}
                      </p>
                      <p className="text-xs text-[#999999]">
                        {isDemo
                          ? "External OAuth linking is disabled in Judge Demo Mode — continue to add projects, resumes, or certificates in the next step."
                          : githubOAuthEnabled
                          ? "Read-only repository & commit metadata telemetry"
                          : "GitHub OAuth is not configured in this environment — add your repositories manually in Step 7 or connect once OAuth keys are set."}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#999999]">
                    {githubArtifacts.length} repos
                  </span>
                </div>
              </div>

              {githubArtifacts.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {githubArtifacts.map((repo) => (
                    <div
                      key={repo.id}
                      className="rounded-md border border-[#292929] bg-[#111111] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-[#F5F3EE]">
                          {repo.title}
                        </span>
                        {repo.sourceUrl && (
                          <a
                            href={repo.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#C6B99F] hover:text-[#F5F3EE]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                      {repo.subtitle && (
                        <p className="mt-1 font-mono text-xs text-[#999999]">
                          {repo.subtitle}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {currentStep === 7 && (
            <section className="space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
              <div>
                <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
                  Projects &amp; Certificates
                </h1>
                <p className="mt-1 text-sm text-[#999999]">
                  Add flagship engineering projects, repositories, or
                  third-party credentials to ground your Digital Twin.
                </p>
              </div>

              <form
                onSubmit={handleAddEvidence}
                className="space-y-4 rounded-md border border-[#292929] bg-[#111111] p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEvidenceType("project")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                      evidenceType === "project"
                        ? "border-[#C6B99F] bg-[#C6B99F]/10 text-[#F5F3EE]"
                        : "border-[#292929] bg-[#171717] text-[#999999]"
                    )}
                  >
                    <FolderGit2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Project</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEvidenceType("certificate")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                      evidenceType === "certificate"
                        ? "border-[#C6B99F] bg-[#C6B99F]/10 text-[#F5F3EE]"
                        : "border-[#292929] bg-[#171717] text-[#999999]"
                    )}
                  >
                    <Award className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Certificate</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#999999]">
                      {evidenceType === "project"
                        ? "Project Title"
                        : "Certificate Title"}
                    </label>
                    <input
                      type="text"
                      value={evidenceTitle}
                      onChange={(e) => setEvidenceTitle(e.target.value)}
                      placeholder={
                        evidenceType === "project"
                          ? "Distributed Task Queue"
                          : "AWS Certified Solutions Architect"
                      }
                      className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#171717] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#999999]">
                      {evidenceType === "project"
                        ? "Summary / Architecture"
                        : "Issuing Organization & Year"}
                    </label>
                    <input
                      type="text"
                      value={evidenceSubtitle}
                      onChange={(e) => setEvidenceSubtitle(e.target.value)}
                      placeholder={
                        evidenceType === "project"
                          ? "Low-latency event pipeline handling 10k jobs/sec"
                          : "Amazon Web Services • 2025"
                      }
                      className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#171717] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#999999]">
                      Reference URL (optional, https://)
                    </label>
                    <input
                      type="url"
                      value={evidenceUrl}
                      onChange={(e) => setEvidenceUrl(e.target.value)}
                      placeholder="https://github.com/username/project"
                      className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#171717] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                    />
                  </div>
                  {evidenceType === "project" && (
                    <div>
                      <label className="block text-xs font-medium text-[#999999]">
                        Tech Stack (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={evidenceTechInput}
                        onChange={(e) => setEvidenceTechInput(e.target.value)}
                        placeholder="TypeScript, PostgreSQL, Docker"
                        className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#171717] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    disabled={addingEvidence}
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>
                      {addingEvidence
                        ? "Adding..."
                        : `Add ${evidenceType === "project" ? "Project" : "Certificate"}`}
                    </span>
                  </Button>
                </div>
              </form>

              <div className="space-y-3">
                <h2 className="text-xs font-medium uppercase tracking-[0.08em] text-[#707070]">
                  Attached Evidence ({projectAndCertArtifacts.length})
                </h2>

                {projectAndCertArtifacts.length === 0 ? (
                  <div className="rounded-md border border-[#292929] bg-[#111111] p-6 text-center text-xs text-[#999999]">
                    No manual projects or certificates added yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {projectAndCertArtifacts.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 rounded-md border border-[#292929] bg-[#111111] p-4"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {item.type === "project" ? (
                              <FolderGit2
                                className="h-4 w-4 shrink-0 text-[#C6B99F]"
                                strokeWidth={1.6}
                              />
                            ) : (
                              <Award
                                className="h-4 w-4 shrink-0 text-[#91A58C]"
                                strokeWidth={1.6}
                              />
                            )}
                            <span className="truncate text-sm font-medium text-[#F5F3EE]">
                              {item.title}
                            </span>
                          </div>
                          {item.subtitle && (
                            <p className="mt-1 truncate text-xs text-[#999999]">
                              {item.subtitle}
                            </p>
                          )}
                          {item.sourceUrl && (
                            <a
                              href={item.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-[#C6B99F] hover:underline"
                            >
                              <span className="truncate">{item.sourceUrl}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${item.title}`}
                          onClick={() => handleDeleteEvidence(item.id)}
                          className="rounded p-1 text-[#707070] transition-colors hover:bg-[#1D1D1D] hover:text-[#C77D75]"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {currentStep === 8 && (
            <section className="space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
              <div className="mx-auto max-w-2xl text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[#C6B99F]/40 bg-[#1D1D1D] text-[#C6B99F]">
                  <BrainCircuit className="h-6 w-6" strokeWidth={1.6} />
                </div>
                <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
                  Ready to Generate Your Digital Twin
                </h1>
                <p className="mt-2 text-sm text-[#999999]">
                  Capabl will synthesize your target role, declared technical
                  skills, and attached evidence into an initial traceable skill
                  graph.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-md border border-[#292929] bg-[#111111] p-4">
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[#707070]">
                    Target Track
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#F5F3EE]">
                    {targetRole}
                  </p>
                </div>
                <div className="rounded-md border border-[#292929] bg-[#111111] p-4">
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[#707070]">
                    Declared Stack
                  </p>
                  <p className="mt-1 font-mono text-sm font-medium text-[#C6B99F]">
                    {selectedSkills.length} skills
                  </p>
                </div>
                <div className="rounded-md border border-[#292929] bg-[#111111] p-4">
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[#707070]">
                    Evidence Linked
                  </p>
                  <p className="mt-1 font-mono text-sm font-medium text-[#91A58C]">
                    {artifacts.length} artifacts
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-md border border-[#292929] bg-[#111111] p-4">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A56B]"
                  strokeWidth={1.6}
                />
                <p className="text-xs leading-relaxed text-[#999999]">
                  Extracted skills and baseline Twin scores are AI-assisted,
                  evidence-backed evaluations — not formally accredited
                  certifications.
                </p>
              </div>

              <div className="flex justify-center">
                <Button
                  type="button"
                  size="lg"
                  disabled={synthesizing}
                  onClick={handleSynthesizeTwin}
                >
                  {synthesizing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Synthesizing Digital Twin...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" strokeWidth={1.6} />
                      <span>Generate Digital Twin</span>
                    </>
                  )}
                </Button>
              </div>
            </section>
          )}
        </motion.div>

        {/* Footer Controls */}
        <footer className="flex items-center justify-between border-t border-[#292929] pt-5">
          <Button
            type="button"
            variant="secondary"
            disabled={currentStep <= 1 || savingDraft}
            onClick={() => goToStep(currentStep - 1)}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.6} />
            <span>Back</span>
          </Button>

          {currentStep < 8 ? (
            <Button
              type="button"
              variant="default"
              disabled={savingDraft}
              onClick={() => goToStep(currentStep + 1)}
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
            </Button>
          ) : (
            <Button
              type="button"
              variant="default"
              disabled={synthesizing}
              onClick={handleSynthesizeTwin}
            >
              <span>{synthesizing ? "Synthesizing..." : "Generate Digital Twin"}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
            </Button>
          )}
        </footer>
      </main>
    </div>
  );
}
