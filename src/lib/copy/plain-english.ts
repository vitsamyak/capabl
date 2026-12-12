export const CAPABL_COPY = {
  brand: {
    name: "CAPABL",
    tagline: "Turn Potential Into Proof.",
    aiDisclaimer:
      "Capabl scores are AI-assisted evaluations based on your work—not formal degrees or official certifications.",
    samplePreviewBadge: "Sample Preview",
  },
  terms: {
    overviewSubtitle: "Your skills based on your work",
    careerReadiness: "How ready you are for your target job",
    skillVelocity: "How your skills are improving",
    verifiedCompetencies: "Skills supported by your work",
    artifactIngestion: "Add your projects and certificates",
    synthesizeTwin: "Build Your Digital Twin",
    roleAlignment: "How well your skills match the job",
    capabilityGraph: "Your Skills Overview",
    continuousUpdates: "Keep Your Skills Updated",
    progressOverTime: "Your Progress Over Time",
    compareTargetRole: "How You Compare to Strong Candidates",
  },
  verificationStatuses: {
    Verified: {
      label: "Tested & Verified",
      explanation: "Confirmed by a passed coding challenge, workplace task, or AI interview.",
    },
    Inferred: {
      label: "Supported by Work",
      explanation: "Found in your resume, GitHub code, projects, or certificates.",
    },
    Unverified: {
      label: "Self-Reported",
      explanation: "Added by you—upload matching work or complete an assessment to verify.",
    },
  },
  nav: {
    newAssessment: "New Assessment",
    overview: "Overview",
    myTwin: "My Digital Twin",
    assessments: "Skill Assessments",
    interview: "AI Interview",
    arena: "Coding Arena",
    analytics: "Progress & Analytics",
    roadmap: "Learning Plan",
    settings: "Settings",
  },
  states: {
    aiUnavailable:
      "AI analysis is temporarily unavailable right now. Your work is saved—please try again in a moment.",
    connectionError:
      "We couldn't reach the server. Check your internet connection and try again.",
    sandboxUnavailable:
      "The code runner isn't available right now. Please try again in a moment.",
  },
} as const;

const INTERNAL_LEAK_PATTERNS = [
  /GEMINI_API_KEY/gi,
  /SANDBOX_API_URL/gi,
  /SANDBOX_API_SECRET/gi,
  /ALLOW_LOCAL_SANDBOX/gi,
  /GITHUB_CLIENT_(ID|SECRET)/gi,
  /GOOGLE_CLIENT_(ID|SECRET)/gi,
  /UPSTASH_REDIS/gi,
  /RESEND_API_KEY/gi,
  /Magic-byte validated/gi,
  /Wave \d+/gi,
  /\.env\b/gi,
  /from database state/gi,
  /deterministic-fallback/gi,
  /Heuristic static analysis/gi,
];

export function sanitizeUserFacingText(text: string): string {
  const clean = text.trim();
  for (const pattern of INTERNAL_LEAK_PATTERNS) {
    if (pattern.test(clean)) {
      return CAPABL_COPY.states.aiUnavailable;
    }
  }
  return clean;
}

export function formatFriendlyApiError(params: {
  status?: number;
  serverError?: string | null;
  code?: string | null;
  fallback?: string;
}): string {
  const { status, serverError, code, fallback } = params;

  if (code === "SANDBOX_UNAVAILABLE") {
    return CAPABL_COPY.states.sandboxUnavailable;
  }

  if (code === "AI_UNAVAILABLE" || status === 503) {
    if (serverError && !INTERNAL_LEAK_PATTERNS.some((p) => p.test(serverError))) {
      return serverError;
    }
    return CAPABL_COPY.states.aiUnavailable;
  }

  if (status === 429) {
    return "You're sending requests too quickly. Please wait a few seconds and try again.";
  }

  if (status === 401) {
    return "Your session expired. Please sign in again.";
  }

  if (status === 403) {
    return serverError && !INTERNAL_LEAK_PATTERNS.some((p) => p.test(serverError))
      ? serverError
      : "This action isn't available for your current account mode.";
  }

  if (serverError) {
    const cleaned = sanitizeUserFacingText(serverError);
    if (cleaned !== CAPABL_COPY.states.aiUnavailable) {
      return cleaned;
    }
  }

  return (
    fallback ||
    "Something didn't work as expected. Please try again in a moment."
  );
}
