"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AnimatePresence, motion } from "motion/react";
import BlurText from "@/components/BlurText";
import { AmbientGradientBackground } from "@/components/backgrounds/AmbientGradientBackground";
import { BrandIcon } from "@/components/brand/BrandIcons";
import { CapablLogo } from "@/components/brand/CapablLogo";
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
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { IntegrationSyncBanner } from "@/components/ui/IntegrationSyncBanner";
import { ProgressBar } from "@/components/ui/progress";
import { EditorialText, PageHeading } from "@/components/ui/Typography";
import { useIntegrationSync } from "@/hooks/useIntegrationSync";
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from "@/lib/motion/tokens";
import { getSyncStateLabel, isSyncInProgress } from "@/lib/sync/lifecycle";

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
  githubConnected?: boolean;
  githubNeedsReconnect?: boolean;
  githubUsername: string | null;
  githubConnectedAt: string | null;
  githubPrivateCodeConsent?: boolean;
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
  initialStepOverride?: number;
  githubJustConnected?: boolean;
  githubOAuthEnabled: boolean;
  isDemo?: boolean;
}

const STEPS = [
  { step: 1, title: "Personal Information", shortTitle: "About You" },
  { step: 2, title: "Education Details", shortTitle: "Education" },
  { step: 3, title: "Target Job Role", shortTitle: "Target Job" },
  { step: 4, title: "Core Skills", shortTitle: "Core Skills" },
  { step: 5, title: "Resume Upload", shortTitle: "Resume" },
  { step: 6, title: "GitHub Connection", shortTitle: "GitHub" },
  { step: 7, title: "Projects & Certificates", shortTitle: "Projects" },
  { step: 8, title: "Build Digital Twin", shortTitle: "Finish" },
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
  initialStepOverride,
  githubJustConnected = false,
  githubOAuthEnabled,
  isDemo = false,
}: OnboardingWizardProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastResumeFileRef = useRef<File | null>(null);
  const githubReturnHandledRef = useRef(false);

  const [currentStep, setCurrentStep] = useState<number>(
    Math.min(
      8,
      Math.max(1, initialStepOverride || initialUser.onboardingStep || 1)
    )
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
  const [resumeSummaryDraft, setResumeSummaryDraft] = useState<string>(() => {
    const first = initialArtifacts.find((a) => a.type === "resume");
    const s = first?.metadata?.structured as
      | { candidateSummary?: string }
      | undefined;
    return s?.candidateSummary ?? "";
  });
  const [resumeApproved, setResumeApproved] = useState<boolean>(() => {
    const first = initialArtifacts.find((a) => a.type === "resume");
    return first?.metadata?.reviewStatus === "approved";
  });
  const [savingResumeReview, setSavingResumeReview] = useState(false);
  const [githubConnected, setGithubConnected] = useState<boolean>(
    Boolean(initialUser.githubConnected || initialUser.githubUsername)
  );
  const [githubUsername, setGithubUsername] = useState<string | null>(
    initialUser.githubUsername
  );
  const [githubPrivateCodeConsent, setGithubPrivateCodeConsent] = useState(
    Boolean(initialUser.githubPrivateCodeConsent)
  );
  const [savingGithubConsent, setSavingGithubConsent] = useState(false);

  // Step 7 Manual Project / Certificate form state
  const [evidenceType, setEvidenceType] = useState<"project" | "certificate">(
    "project"
  );
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceSubtitle, setEvidenceSubtitle] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [evidenceTechInput, setEvidenceTechInput] = useState("");

  // Global status / error / loading states
  const [savingDraft, setSavingDraft] = useState(false);
  const [disconnectingGithub, setDisconnectingGithub] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { records: syncRecords, runSync } = useIntegrationSync({
    platforms: ["github", "resume", "portfolio", "digital_twin"],
    initialSeeds: {
      github:
        initialUser.githubConnected || initialUser.githubUsername
          ? {
              lastSyncedCount: initialArtifacts.filter(
                (a) => a.type === "github_repo"
              ).length,
              lastSyncedSummary: initialUser.githubUsername
                ? `Connected to @${initialUser.githubUsername}`
                : "GitHub account connected",
            }
          : undefined,
      resume: initialUser.resumeFileName
        ? { lastSyncedSummary: `Resume on file: ${initialUser.resumeFileName}` }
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
          if (Array.isArray(statusData.artifacts)) {
            setArtifacts((prev) => [
              ...statusData.artifacts,
              ...prev.filter((a) => a.type !== "github_repo"),
            ]);
          }
        }
        router.refresh();
      } else if (platform === "digital_twin") {
        router.push("/dashboard");
        router.refresh();
      }
    },
  });

  const addingEvidence = isSyncInProgress(syncRecords.portfolio.state);
  const uploadingResume = isSyncInProgress(syncRecords.resume.state);
  const syncingGithub =
    isSyncInProgress(syncRecords.github.state) || disconnectingGithub;
  const synthesizing = isSyncInProgress(syncRecords.digital_twin.state);

  const progressPercent = Math.round((currentStep / 8) * 100);
  const resumeArtifacts = artifacts.filter((a) => a.type === "resume");
  const githubArtifacts = artifacts.filter((a) => a.type === "github_repo");
  const projectAndCertArtifacts = artifacts.filter(
    (a) => a.type === "project" || a.type === "certificate"
  );
  const isGithubConnected = Boolean(githubConnected || githubUsername);

  useEffect(() => {
    if (!githubJustConnected || isDemo || githubReturnHandledRef.current) {
      return;
    }
    githubReturnHandledRef.current = true;
    setCurrentStep(6);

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
          if (Array.isArray(statusData.artifacts)) {
            setArtifacts((prev) => [
              ...statusData.artifacts,
              ...prev.filter((a) => a.type !== "github_repo"),
            ]);
          }
          await handleGitHubSync();
        } else {
          setGithubConnected(false);
          setErrorMessage(
            "GitHub authorization wasn't completed or needs to be reconnected. Please try connecting GitHub again."
          );
        }
      } catch {
        setErrorMessage("Could not verify your GitHub connection right now.");
      } finally {
        router.replace("/onboarding?step=6", { scroll: false });
        router.refresh();
      }
    })();
    // Only run once when returning from GitHub OAuth callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [githubJustConnected, isDemo]);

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
        setErrorMessage(data.error || "Could not save your progress. Please try again.");
        return false;
      }
      return true;
    } catch {
      setErrorMessage("Connection error while saving your progress.");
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

    await runSync(
      "portfolio",
      async ({ signal, setStage }) => {
        setStage("connecting", `Saving "${evidenceTitle.trim()}"...`);
        const techStack = evidenceTechInput
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);

        setStage("syncing", "Storing verified work artifact...");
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
          signal,
        });
        setStage("processing", "Linking artifact to your Digital Twin...");
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to save evidence artifact.");
        }

        setArtifacts((prev) => [data.artifact, ...prev]);
        setEvidenceTitle("");
        setEvidenceSubtitle("");
        setEvidenceUrl("");
        setEvidenceTechInput("");
        return { kind: evidenceType };
      },
      {
        syncedCount: () => 1,
        completedMessage: (d) =>
          `${d.kind === "project" ? "Project" : "Certificate"} added to your evidence profile.`,
      }
    );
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
        setErrorMessage(data.error || "Could not remove this item. Please try again.");
        return;
      }
      setArtifacts((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setErrorMessage("Connection error while removing this item.");
    }
  }

  async function handleResumeUpload(file: File | undefined) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setErrorMessage("Upload a valid PDF or DOCX resume under 4MB.");
      return;
    }
    lastResumeFileRef.current = file;
    setErrorMessage(null);
    setStatusMessage(null);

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
        if (data.artifact) {
          setArtifacts((prev) => [
            data.artifact,
            ...prev.filter((a) => a.type !== "resume"),
          ]);
        }
        if (data.structured) {
          setResumeSummaryDraft(data.structured.candidateSummary || "");
          setResumeApproved(false);
        }
        return {
          resumeFileName: savedName,
          charCount:
            typeof data.artifact?.metadata?.charCount === "number"
              ? (data.artifact.metadata.charCount as number)
              : null,
          aiWarning: Boolean(data.aiWarning),
        };
      },
      {
        timeoutMs: 60_000,
        syncedCount: (d) => d.charCount,
        completedMessage: (d) =>
          d.aiWarning
            ? `Resume "${d.resumeFileName}" saved, though AI reading is temporarily unavailable.`
            : d.charCount !== null
              ? `Resume "${d.resumeFileName}" read (${d.charCount.toLocaleString()} characters)—review extracted details below.`
              : `Resume "${d.resumeFileName}" parsed—review extracted details below.`,
      }
    );
  }

  async function handleApproveResumeDetails() {
    const resumeArt = resumeArtifacts[0];
    const structured = resumeArt?.metadata?.structured as
      | {
          candidateSummary?: string;
          targetRoleHint?: string;
          education?: Array<{ institution: string; degree?: string; graduationYear?: string }>;
          experience?: Array<{ role: string; company: string; period?: string; highlights?: string[] }>;
          projects?: Array<{ title: string; summary?: string; techStack?: string[] }>;
          skillClaims?: Array<{ name: string; evidenceQuote: string }>;
        }
      | undefined;
    if (!resumeArt || !structured) return;

    setSavingResumeReview(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/evidence/resume", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          artifactId: resumeArt.id,
          applyToProfile: true,
          structured: {
            ...structured,
            candidateSummary: resumeSummaryDraft,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(data.error || "Could not save reviewed resume details.");
        return;
      }
      if (data.artifact) {
        setArtifacts((prev) => [
          data.artifact,
          ...prev.filter((a) => a.id !== data.artifact.id),
        ]);
      }
      if (structured.education?.[0]) {
        if (!educationInstitution) {
          setEducationInstitution(structured.education[0].institution);
        }
        if (!educationDegree && structured.education[0].degree) {
          setEducationDegree(structured.education[0].degree);
        }
      }
      if (structured.skillClaims?.length) {
        setSelectedSkills((prev) =>
          Array.from(
            new Set([...prev, ...structured.skillClaims!.map((s) => s.name)])
          ).slice(0, 30)
        );
      }
      setResumeApproved(true);
      setStatusMessage("Approved resume details saved to your profile.");
    } catch {
      setErrorMessage("Connection error while saving resume details.");
    } finally {
      setSavingResumeReview(false);
    }
  }

  async function handleDeleteResume() {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/evidence/resume", { method: "DELETE" });
      if (!res.ok) {
        setErrorMessage("Could not remove your resume.");
        return;
      }
      setResumeFileName(null);
      setResumeSummaryDraft("");
      setResumeApproved(false);
      setArtifacts((prev) => prev.filter((a) => a.type !== "resume"));
      setStatusMessage("Resume removed.");
    } catch {
      setErrorMessage("Connection error while removing resume.");
    }
  }

  async function handleGitHubSync() {
    setErrorMessage(null);
    setStatusMessage(null);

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
          throw new Error(
            data.error ||
              "GitHub import isn't available right now—you can add your projects manually in the next step."
          );
        }

        if (res.status === 202 && data.job?.id) {
          const completedJob = await pollJob(data.job.id as string);
          const jobResult = (completedJob.result ?? {}) as {
            githubUsername?: string;
            importedCount?: number;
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
            if (Array.isArray(statusData.artifacts)) {
              setArtifacts((prev) => [
                ...statusData.artifacts,
                ...prev.filter((a) => a.type !== "github_repo"),
              ]);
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

        setStage("processing", "Processing repository metadata...");
        setGithubConnected(true);
        if (data.githubUsername) {
          setGithubUsername(data.githubUsername);
        }
        if (Array.isArray(data.artifacts)) {
          setArtifacts((prev) => [
            ...data.artifacts,
            ...prev.filter((a) => a.type !== "github_repo"),
          ]);
        }
        router.refresh();
        return {
          importedCount:
            typeof data.importedCount === "number"
              ? (data.importedCount as number)
              : Array.isArray(data.artifacts)
                ? data.artifacts.length
                : 0,
          unchanged: Boolean(data.unchanged),
        };
      },
      {
        timeoutMs: 60_000,
        syncedCount: (d) => d.importedCount,
        completedMessage: (d) =>
          d.unchanged
            ? `GitHub is already up to date (${d.importedCount} repositories).`
            : `Synced ${d.importedCount} GitHub ${d.importedCount === 1 ? "repository" : "repositories"} to your Digital Twin.`,
      }
    );
  }

  async function handleToggleGithubConsent(nextValue: boolean) {
    setErrorMessage(null);
    setSavingGithubConsent(true);
    try {
      const res = await fetch("/api/integrations/github", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ githubPrivateCodeConsent: nextValue }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMessage(data.error || "Unable to save repository privacy preference.");
        return;
      }
      setGithubPrivateCodeConsent(nextValue);
      setStatusMessage(
        nextValue
          ? "Private repository code snippets enabled for AI analysis."
          : "Private repositories switched to metadata-only mode."
      );
    } catch {
      setErrorMessage("Network error while saving privacy preference.");
    } finally {
      setSavingGithubConsent(false);
    }
  }

  async function handleGitHubDisconnect() {
    setErrorMessage(null);
    setStatusMessage(null);
    setDisconnectingGithub(true);
    try {
      const res = await fetch("/api/integrations/github", {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMessage(data.error || "Unable to disconnect GitHub.");
        return;
      }
      setGithubConnected(false);
      setGithubUsername(null);
      setArtifacts((prev) => prev.filter((a) => a.type !== "github_repo"));
      setStatusMessage("GitHub account disconnected.");
      router.refresh();
    } catch {
      setErrorMessage("Network error while disconnecting GitHub.");
    } finally {
      setDisconnectingGithub(false);
    }
  }

  async function handleSynthesizeTwin() {
    setErrorMessage(null);
    setStatusMessage(null);

    const outcome = await runSync(
      "digital_twin",
      async ({ signal, setStage, pollJob }) => {
        setStage("connecting", "Saving onboarding progress and connecting...");
        await persistStep(8);
        const res = await fetch("/api/twin/synthesize?async=true", {
          method: "POST",
          signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data.error ||
              "Could not build your Digital Twin right now. Your progress is saved—please try again in a moment."
          );
        }

        if (res.status === 202 && data.job?.id) {
          const completedJob = await pollJob(data.job.id as string);
          return {
            skillsUpdated:
              typeof (completedJob.result as Record<string, unknown> | undefined)
                ?.skillsUpdated === "number"
                ? ((completedJob.result as Record<string, unknown>)
                    .skillsUpdated as number)
                : null,
          };
        }

        setStage("processing", "Finalizing your Digital Twin profile...");
        return {
          skillsUpdated:
            typeof data.skillsUpdated === "number"
              ? (data.skillsUpdated as number)
              : null,
        };
      },
      {
        timeoutMs: 65_000,
        syncedCount: (d) => d.skillsUpdated,
        completedMessage: () => "Your Digital Twin is ready.",
      }
    );

    if (outcome.ok) {
      router.push("/dashboard");
      router.refresh();
    }
  }

  const [resumeDragActive, setResumeDragActive] = useState(false);

  const allSkillOptions = Array.from(
    new Set([...DEFAULT_SKILL_OPTIONS, ...selectedSkills])
  );

  return (
    <div className="relative min-h-screen overflow-x-clip bg-transparent text-[#F5F3EE]">
      <AmbientGradientBackground position="top" intensity="subtle" />

      {/* Minimal Focused Header */}
      <header className="sticky top-0 z-30 border-b border-[#292929] bg-[#0B0B0B]/75 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="inline-flex items-center">
              <CapablLogo variant="compact" size="md" wordmarkClassName="text-base" />
            </Link>
            <Badge variant="champagne" className="font-mono uppercase">
              Onboarding
            </Badge>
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

      <main className="relative z-10 mx-auto max-w-5xl space-y-6 px-6 py-8">
        {/* 8-Step Progress Card */}
        <Card
          variant="featured"
          padding="md"
          aria-label="Onboarding Progress"
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#C6B99F]">
                Digital Twin Setup
              </p>
              <p className="mt-0.5 text-xs text-[#999999]">
                Step {currentStep}: {STEPS[currentStep - 1]?.title}
              </p>
            </div>
            <Badge variant="champagne" className="font-mono tabular-nums">
              {progressPercent}% Complete
            </Badge>
          </div>

          <ProgressBar value={progressPercent} tone="champagne" />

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
                    "relative flex flex-col items-start rounded-lg border p-2.5 text-left transition-colors duration-150",
                    isActive
                      ? "border-[#C6B99F] bg-[#1D1D1D] text-[#F5F3EE]"
                      : isCompleted
                        ? "border-[#292929] bg-[#1D1D1D] text-[#F5F3EE] hover:border-[#3D3D3D]"
                        : "border-[#292929] bg-[#111111] text-[#8E8C86] hover:border-[#3D3D3D] hover:text-[#F5F3EE]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="onboarding-active-step-bar"
                      transition={MOTION_SPRING.indicator}
                      className="absolute inset-x-2 top-0 h-[2px] rounded-full bg-[#C6B99F]"
                    />
                  )}
                  <span
                    className={cn(
                      "flex items-center gap-1 font-mono text-[11px] font-medium tabular-nums",
                      isActive
                        ? "text-[#C6B99F]"
                        : isCompleted
                          ? "text-[#91A58C]"
                          : "text-[#8E8C86]"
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
        </Card>

        <AnimatePresence initial={false}>
          {statusMessage && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="status"
              className="rounded-md border border-[#91A58C]/40 bg-[#91A58C]/10 px-4 py-3 text-xs font-medium text-[#91A58C]"
            >
              {statusMessage}
            </motion.div>
          )}
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 px-4 py-3 text-xs font-medium text-[#C77D75]"
            >
              {errorMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Step Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{
              duration: MOTION_DURATION.fast,
              ease: MOTION_EASE.editorial,
            }}
          >
          {currentStep === 1 && (
            <section className="space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <UserIcon className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <h1 className="type-h1 font-display text-[#F5F3EE]">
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
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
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
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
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
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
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
                  <h1 className="type-h1 font-display text-[#F5F3EE]">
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
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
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
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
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
                    className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#111111] px-3 font-mono text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>
              </div>
            </section>
          )}

          {currentStep === 3 && (
            <section className="space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
              <div>
                <h1 className="type-h1 font-display text-[#F5F3EE]">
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
            <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div className="flex flex-col space-y-5 rounded-lg border border-[#292929] bg-[#171717] p-5 lg:col-span-7">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
                      Step 4 • Core Stack
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#999999]">
                      {selectedSkills.length} selected
                    </span>
                  </div>
                  <h1 className="mt-2 type-h1 font-display text-[#F5F3EE]">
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
                      className="h-9 flex-1 rounded-md border border-[#292929] bg-[#111111] px-3 text-xs text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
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
                    Capabl checks the skills you pick against your resume,
                    GitHub code, and projects before setting your starting scores.
                  </p>
                </div>
              </div>

              {/* Quick Preview Cards mirroring Stitch Step 4 Bento */}
              <div className="flex flex-col gap-6 lg:col-span-5">
                <div className="rounded-lg border border-[#292929] bg-[#171717] p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-semibold text-[#F5F3EE]">
                      Resume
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
                      ? `Uploaded: ${resumeFileName}`
                      : "PDF or DOCX up to 4MB"}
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
                <h1 className="type-h1 font-display text-[#F5F3EE]">
                  Resume Upload
                </h1>
                <p className="mt-1 text-sm text-[#999999]">
                  Upload your latest PDF or DOCX resume (up to 4MB). We pull out
                  your experience, education, projects, and tech skills.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  e.target.value = "";
                  void handleResumeUpload(chosen);
                }}
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setResumeDragActive(true);
                }}
                onDragLeave={() => setResumeDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setResumeDragActive(false);
                  handleResumeUpload(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                  "cursor-pointer rounded-xl border border-dashed p-10 text-center transition-all duration-150",
                  resumeDragActive
                    ? "border-[#C6B99F] bg-[#C6B99F]/8"
                    : "border-[#292929] bg-[#111111] hover:border-[#C6B99F]/70 hover:bg-[#141414]"
                )}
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
                    ? "Checking and reading your resume..."
                    : "Drag & drop your resume or browse files"}
                </h2>
                <p className="mt-1 text-xs text-[#999999]">
                  PDF or DOCX up to 4MB
                </p>
                <div className="mt-5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={uploadingResume}
                  >
                    {uploadingResume
                      ? getSyncStateLabel(syncRecords.resume.state)
                      : "Browse Files"}
                  </Button>
                </div>
              </div>

              <IntegrationSyncBanner
                record={syncRecords.resume}
                onRetry={() => {
                  if (lastResumeFileRef.current) {
                    void handleResumeUpload(lastResumeFileRef.current);
                  } else {
                    fileInputRef.current?.click();
                  }
                }}
              />

              {(resumeFileName || resumeArtifacts.length > 0) && (() => {
                const resumeMeta = (resumeArtifacts[0]?.metadata ?? {}) as {
                  charCount?: number;
                  structured?: {
                    education?: Array<{ institution: string; degree?: string }>;
                    experience?: Array<{ role: string; company: string; period?: string }>;
                    projects?: Array<{ title: string; summary?: string }>;
                    skillClaims?: Array<{ name: string; evidenceQuote: string }>;
                  };
                  reviewStatus?: string;
                };
                const structured = resumeMeta.structured;
                return (
                  <div className="space-y-4 rounded-md border border-[#91A58C]/40 bg-[#1D1D1D] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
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
                            {typeof resumeMeta.charCount === "number"
                              ? `${resumeMeta.charCount} characters read`
                              : "Resume uploaded"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded border border-[#292929] bg-[#111111] px-2.5 py-1 text-[11px] font-medium text-[#91A58C]">
                          {resumeApproved ? "Reviewed & Saved" : structured ? "Needs Review" : "Attached"}
                        </span>
                        <button
                          type="button"
                          onClick={handleDeleteResume}
                          className="rounded border border-[#292929] bg-[#111111] px-2.5 py-1 text-[11px] text-[#999999] hover:text-[#C77D75]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    {structured && (
                      <div className="space-y-3 border-t border-[#292929] pt-3 text-xs">
                        <p className="font-medium text-[#C6B99F]">
                          Review Extracted Resume Details
                        </p>
                        <div>
                          <label className="block text-[11px] text-[#999999]">
                            Summary (editable)
                          </label>
                          <textarea
                            rows={2}
                            value={resumeSummaryDraft}
                            onChange={(e) => {
                              setResumeSummaryDraft(e.target.value);
                              setResumeApproved(false);
                            }}
                            className="mt-1 w-full rounded border border-[#292929] bg-[#111111] p-2.5 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="rounded border border-[#292929] bg-[#111111] p-3">
                            <p className="text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                              Experience &amp; Education
                            </p>
                            <ul className="mt-1.5 space-y-1 text-[11px] text-[#F5F3EE]">
                              {(structured.experience ?? []).slice(0, 3).map((exp, i) => (
                                <li key={i}>
                                  {exp.role} at {exp.company} {exp.period ? `(${exp.period})` : ""}
                                </li>
                              ))}
                              {(structured.education ?? []).slice(0, 2).map((edu, i) => (
                                <li key={`edu-${i}`} className="text-[#999999]">
                                  {edu.institution} {edu.degree ? `— ${edu.degree}` : ""}
                                </li>
                              ))}
                              {!(structured.experience?.length || structured.education?.length) && (
                                <li className="text-[#8E8C86]">No roles or degrees listed.</li>
                              )}
                            </ul>
                          </div>

                          <div className="rounded border border-[#292929] bg-[#111111] p-3">
                            <p className="text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                              Skills Found &amp; Evidence
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {(structured.skillClaims ?? []).slice(0, 8).map((sc) => (
                                <span
                                  key={sc.name}
                                  title={sc.evidenceQuote}
                                  className="rounded border border-[#292929] bg-[#171717] px-2 py-0.5 text-[11px] text-[#F5F3EE]"
                                >
                                  {sc.name}
                                </span>
                              ))}
                              {!(structured.skillClaims?.length) && (
                                <span className="text-[11px] text-[#8E8C86]">No skills listed.</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            variant={resumeApproved ? "secondary" : "default"}
                            disabled={savingResumeReview}
                            onClick={handleApproveResumeDetails}
                          >
                            {savingResumeReview
                              ? "Saving..."
                              : resumeApproved
                                ? "Update Approved Details"
                                : "Save Approved Details"}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </section>
          )}

          {currentStep === 6 && (
            <section className="space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="type-h1 font-display text-[#F5F3EE]">
                    GitHub Connection
                  </h1>
                  <p className="mt-1 text-sm text-[#999999]">
                    Import your public repositories, programming languages, and
                    project details into your Digital Twin.
                  </p>
                </div>

                {isGithubConnected ? (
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
                      <span>
                        {isSyncInProgress(syncRecords.github.state)
                          ? getSyncStateLabel(syncRecords.github.state)
                          : "Resync Now"}
                      </span>
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={syncingGithub}
                      onClick={handleGitHubDisconnect}
                    >
                      Disconnect &amp; Revoke Access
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
                      signIn("github", {
                        callbackUrl: "/onboarding?step=6&github=connected",
                      })
                    }
                  >
                    <BrandIcon name="github" size={14} tone="monochrome" />
                    <span>Connect GitHub</span>
                  </Button>
                ) : (
                  <span className="rounded border border-[#292929] bg-[#111111] px-2.5 py-1 text-[11px] font-medium text-[#999999]">
                    Optional Step
                  </span>
                )}
              </div>

              <div className="rounded-md border border-[#292929] bg-[#111111] p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <BrandIcon name="github" size={16} tone="champagne" />
                    <div>
                      <p className="text-sm font-medium text-[#F5F3EE]">
                        {githubUsername
                          ? `Connected as @${githubUsername}`
                          : isGithubConnected
                            ? "GitHub account connected"
                            : "No GitHub account linked"}
                      </p>
                      <p className="text-xs text-[#999999]">
                        {isDemo
                          ? "External GitHub linking isn't used in Demo Mode—you can add projects manually in the next step."
                          : initialUser.githubNeedsReconnect && !isGithubConnected
                            ? "Your previous GitHub authorization expired or was revoked. Click Connect GitHub to link it again."
                            : githubOAuthEnabled
                              ? "Read-only access to your public repositories and activity"
                              : "GitHub auto-import isn't set up here yet—you can still add your project links manually in the next step."}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#999999]">
                    {githubArtifacts.length} repos
                  </span>
                </div>

                {!isDemo && githubOAuthEnabled && (
                  <label className="mt-3 flex cursor-pointer items-start gap-2.5 border-t border-[#292929] pt-3 text-xs text-[#999999]">
                    <input
                      type="checkbox"
                      checked={githubPrivateCodeConsent}
                      disabled={savingGithubConsent}
                      onChange={(e) => handleToggleGithubConsent(e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 rounded border-[#292929] bg-[#171717] accent-[#C6B99F]"
                    />
                    <span>
                      Allow AI to inspect short code snippets from private repositories (never `.env` or secret files). Leave unchecked for metadata-only sync.
                    </span>
                  </label>
                )}
              </div>

              <IntegrationSyncBanner
                record={syncRecords.github}
                onRetry={handleGitHubSync}
                retryDisabled={isDemo}
              />

              {githubArtifacts.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {githubArtifacts.map((repo) => {
                    const summary =
                      typeof repo.metadata?.summary === "string"
                        ? repo.metadata.summary
                        : null;
                    const frameworks = Array.isArray(repo.metadata?.frameworks)
                      ? (repo.metadata.frameworks as string[]).slice(0, 5)
                      : [];
                    return (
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
                        {summary && (
                          <p className="mt-2 text-xs leading-relaxed text-[#CCCCCC]">
                            {summary}
                          </p>
                        )}
                        {frameworks.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {frameworks.map((fw) => (
                              <span
                                key={fw}
                                className="rounded border border-[#292929] bg-[#171717] px-2 py-0.5 font-mono text-[10px] text-[#C6B99F]"
                              >
                                {fw}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {currentStep === 7 && (
            <section className="space-y-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
              <div>
                <h1 className="type-h1 font-display text-[#F5F3EE]">
                  Projects &amp; Certificates
                </h1>
                <p className="mt-1 text-sm text-[#999999]">
                  Add your key projects, code links, or certificates to back up
                  your skills.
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
                      className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#171717] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#999999]">
                      {evidenceType === "project"
                        ? "Short Summary"
                        : "Organization & Year"}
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
                      className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#171717] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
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
                      className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#171717] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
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
                        className="mt-1.5 h-10 w-full rounded-md border border-[#292929] bg-[#171717] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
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
                        ? getSyncStateLabel(syncRecords.portfolio.state)
                        : `Add ${evidenceType === "project" ? "Project" : "Certificate"}`}
                    </span>
                  </Button>
                </div>
              </form>

              <IntegrationSyncBanner record={syncRecords.portfolio} />

              <div className="space-y-3">
                <h2 className="text-xs font-medium uppercase tracking-[0.08em] text-[#8E8C86]">
                  Added Projects &amp; Certificates ({projectAndCertArtifacts.length})
                </h2>

                {projectAndCertArtifacts.length === 0 ? (
                  <div className="rounded-md border border-[#292929] bg-[#111111] p-6 text-center text-xs text-[#999999]">
                    No projects or certificates added yet.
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
                          className="rounded p-1 text-[#8E8C86] transition-colors hover:bg-[#1D1D1D] hover:text-[#C77D75]"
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
                <PageHeading as="h1" className="mt-4">
                  <span className="sr-only">
                    Ready to Build Your Digital Twin
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-flex flex-wrap items-baseline justify-center gap-x-2"
                  >
                    <BlurText
                      as="span"
                      text="Ready to Build Your"
                      delay={28}
                      animateBy="words"
                      direction="top"
                      trigger="view"
                      className="inline-flex justify-center font-display"
                    />
                    <EditorialText tone="champagne">Digital Twin</EditorialText>
                  </span>
                </PageHeading>
                <p className="mt-2 text-sm text-[#999999]">
                  Capabl will review your target role, selected skills, and
                  uploaded work to build your starting skill profile.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-md border border-[#292929] bg-[#111111] p-4">
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[#8E8C86]">
                    Target Job
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#F5F3EE]">
                    {targetRole}
                  </p>
                </div>
                <div className="rounded-md border border-[#292929] bg-[#111111] p-4">
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[#8E8C86]">
                    Selected Skills
                  </p>
                  <p className="mt-1 font-mono text-sm font-medium text-[#C6B99F]">
                    {selectedSkills.length} skills
                  </p>
                </div>
                <div className="rounded-md border border-[#292929] bg-[#111111] p-4">
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[#8E8C86]">
                    Work Added
                  </p>
                  <p className="mt-1 font-mono text-sm font-medium text-[#91A58C]">
                    {artifacts.length} items
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-md border border-[#292929] bg-[#111111] p-4">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A56B]"
                  strokeWidth={1.6}
                />
                <p className="text-xs leading-relaxed text-[#999999]">
                  Capabl scores are AI-assisted evaluations based on your work—not
                  formal degrees or official certifications.
                </p>
              </div>

              <IntegrationSyncBanner
                record={syncRecords.digital_twin}
                onRetry={handleSynthesizeTwin}
              />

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
                      <span>
                        {getSyncStateLabel(syncRecords.digital_twin.state)}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" strokeWidth={1.6} />
                      <span>Build Your Digital Twin</span>
                    </>
                  )}
                </Button>
              </div>
            </section>
          )}
          </motion.div>
        </AnimatePresence>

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
              <span>{synthesizing ? "Building..." : "Build Your Digital Twin"}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
            </Button>
          )}
        </footer>
      </main>
    </div>
  );
}
