import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ensureChallengesSeeded } from "@/lib/assessments/catalog";

const DEFAULT_JUDGE_DEMO_EMAIL = "judge-demo@capabl.demo";
export const JUDGE_DEMO_PUBLIC_HANDLE = "judge-demo-jordan";

export function isJudgeDemoEnabled(
  env: Record<string, string | undefined> = process.env
): boolean {
  return env.JUDGE_DEMO_ENABLED?.trim().toLowerCase() === "true";
}

export function resolveJudgeDemoEmail(
  env: Record<string, string | undefined> = process.env
): string {
  const configured = env.JUDGE_DEMO_EMAIL?.trim().toLowerCase();
  return configured || DEFAULT_JUDGE_DEMO_EMAIL;
}

const DEMO_PROFILE_DEFAULTS = {
  name: "Jordan Mercer",
  targetRole: "Senior Full-Stack Engineer",
  bio: "Fictional Judge Demo twin modeling 7+ years of distributed TypeScript APIs, PostgreSQL query tuning, and fault-tolerant infrastructure.",
  location: "San Francisco, CA",
  headline: "Senior Full-Stack & Distributed Systems Engineer",
  educationInstitution: "University of Washington",
  educationDegree: "B.S. Computer Science & Engineering",
  graduationYear: "2019",
  selectedSkills: [
    "TypeScript",
    "Next.js",
    "PostgreSQL",
    "Distributed Caching",
    "Kubernetes",
    "LLM Evaluation Pipelines",
  ],
  publicHandle: JUDGE_DEMO_PUBLIC_HANDLE,
  isPublic: true,
  notifyAssessments: true,
  notifyTwinUpdates: true,
  notifyRecruiters: false,
  accentColor: "#C6B99F",
  onboardingStep: 8,
  onboardingCompleted: true,
  githubUsername: "jordan-mercer-demo",
  resumeFileName: "jordan-mercer-engineering-cv.pdf",
  twoFactorEnabled: false,
  isDemo: true,
  role: "judge_demo",
} as const;

interface DemoSkillSeed {
  slug: string;
  name: string;
  domain:
    | "Frontend"
    | "Backend"
    | "Systems"
    | "Cloud & DevOps"
    | "AI & Data"
    | "Architecture";
  score: number;
  targetBenchmark: number;
  verificationStatus: "Verified" | "Partial";
  confidence: number;
  description: string;
}

const DEMO_SKILLS: DemoSkillSeed[] = [
  {
    slug: "typescript-react",
    name: "TypeScript & React Architecture",
    domain: "Frontend",
    score: 89,
    targetBenchmark: 85,
    verificationStatus: "Verified",
    confidence: 0.94,
    description:
      "Strict TypeScript App Router UI, accessibility patterns, and low-latency state orchestration.",
  },
  {
    slug: "postgresql-tuning",
    name: "PostgreSQL & Data Modeling",
    domain: "Backend",
    score: 86,
    targetBenchmark: 82,
    verificationStatus: "Verified",
    confidence: 0.91,
    description:
      "Transactional invariants, advisory locking, index design, and connection pooling.",
  },
  {
    slug: "system-design",
    name: "System Design & Rate Limiting",
    domain: "Architecture",
    score: 84,
    targetBenchmark: 85,
    verificationStatus: "Verified",
    confidence: 0.89,
    description:
      "Fault-tolerant gateway design, backpressure, circuit breaking, and distributed rate controls.",
  },
  {
    slug: "distributed-tracing",
    name: "Observability & Distributed Tracing",
    domain: "Systems",
    score: 87,
    targetBenchmark: 78,
    verificationStatus: "Verified",
    confidence: 0.92,
    description:
      "Sub-millisecond hot-path profiling, LRU+TTL cache data structures, and OpenTelemetry spans.",
  },
  {
    slug: "kubernetes-ops",
    name: "Cloud Deployment & Containers",
    domain: "Cloud & DevOps",
    score: 68,
    targetBenchmark: 75,
    verificationStatus: "Partial",
    confidence: 0.72,
    description:
      "Hardened container runtimes, non-root isolation, network egress policies, and canary rollouts.",
  },
  {
    slug: "ai-eval-pipelines",
    name: "AI Evaluation & Structured Synthesis",
    domain: "AI & Data",
    score: 79,
    targetBenchmark: 80,
    verificationStatus: "Verified",
    confidence: 0.84,
    description:
      "Schema-validated LLM grading rubrics, prompt injection isolation, and deterministic fallbacks.",
  },
];

async function populateJudgeDemoWorkspace(
  tx: Prisma.TransactionClient,
  userId: string
): Promise<void> {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const twin = await tx.digitalTwin.create({
    data: {
      userId,
      version: "v2.4",
      targetRole: DEMO_PROFILE_DEFAULTS.targetRole,
      overallScore: 84,
      readinessScore: 85,
      status: "active",
      lastSyncedAt: new Date(now),
    },
  });

  // Artifacts (all tagged seededDemo: true so core demo evidence stays protected)
  const resumeArtifact = await tx.evidenceArtifact.create({
    data: {
      userId,
      type: "resume",
      title: "jordan-mercer-engineering-cv.pdf",
      subtitle: "Fictional Sample Resume • 7 yrs Full-Stack & Distributed Systems",
      verified: true,
      metadata: {
        seededDemo: true,
        fileName: "jordan-mercer-engineering-cv.pdf",
        extractedSummary:
          "Led API gateway resilience and multi-region PostgreSQL partitioning across high-throughput SaaS workloads.",
        skillsDetected: [
          "TypeScript",
          "PostgreSQL",
          "Distributed Caching",
          "Circuit Breakers",
          "Containers",
        ],
        parsedText:
          "JORDAN MERCER — Staff-track Full-Stack & Distributed Systems Engineer. Designed O(1) TTL caching tiers, partitioned PostgreSQL ledgers, and deterministic AI evaluation harnesses.",
      },
    },
  });

  const repoArtifactOne = await tx.evidenceArtifact.create({
    data: {
      userId,
      type: "github_repo",
      title: "streamline-kv",
      subtitle: "TypeScript • 148 stars (Sample Demo Repo)",
      sourceUrl: "https://github.com/example/streamline-kv",
      verified: true,
      metadata: {
        seededDemo: true,
        fullName: "jordan-mercer-demo/streamline-kv",
        description:
          "Deterministic O(1) LRU cache engine with monotonic TTL eviction semantics.",
        language: "TypeScript",
        stars: 148,
        forks: 19,
        topics: ["caching", "typescript", "data-structures"],
      },
    },
  });

  const repoArtifactTwo = await tx.evidenceArtifact.create({
    data: {
      userId,
      type: "github_repo",
      title: "pg-outbox-relay",
      subtitle: "Go / SQL • 94 stars (Sample Demo Repo)",
      sourceUrl: "https://github.com/example/pg-outbox-relay",
      verified: true,
      metadata: {
        seededDemo: true,
        fullName: "jordan-mercer-demo/pg-outbox-relay",
        description:
          "Transactional PostgreSQL outbox processor with advisory-lock worker leases.",
        language: "Go",
        stars: 94,
        forks: 11,
        topics: ["postgresql", "distributed-systems", "reliability"],
      },
    },
  });

  const projectArtifact = await tx.evidenceArtifact.create({
    data: {
      userId,
      type: "project",
      title: "Adaptive Gateway Rate-Limit Mesh",
      subtitle: "Distributed token-bucket middleware in Redis & PostgreSQL",
      sourceUrl: "https://github.com/example/gateway-rate-mesh",
      verified: true,
      metadata: {
        seededDemo: true,
        summary:
          "Designed sliding-window rate limiter reducing tail-latency retry amplification during downstream brownouts.",
        techStack: ["TypeScript", "PostgreSQL", "Redis", "OpenTelemetry"],
      },
    },
  });

  const certArtifact = await tx.evidenceArtifact.create({
    data: {
      userId,
      type: "certificate",
      title: "Cloud Native Systems & Zero-Trust Runtime Architecture",
      subtitle: "Sample Demo Credential • Systems Engineering Track",
      verified: true,
      metadata: {
        seededDemo: true,
        issuer: "Systems Engineering Fellowship (Sample)",
        credentialId: "DEMO-SYS-2025-8841",
        issuedYear: "2025",
      },
    },
  });

  const artifactsByDomain: Record<string, string[]> = {
    Frontend: [resumeArtifact.id, projectArtifact.id],
    Backend: [resumeArtifact.id, repoArtifactTwo.id, projectArtifact.id],
    Architecture: [resumeArtifact.id, projectArtifact.id],
    Systems: [repoArtifactOne.id, repoArtifactTwo.id],
    "Cloud & DevOps": [certArtifact.id, resumeArtifact.id],
    "AI & Data": [resumeArtifact.id, projectArtifact.id],
  };

  for (const s of DEMO_SKILLS) {
    const skillRow = await tx.skill.upsert({
      where: { slug: s.slug },
      update: {
        name: s.name,
        domain: s.domain,
        description: s.description,
      },
      create: {
        slug: s.slug,
        name: s.name,
        domain: s.domain,
        description: s.description,
      },
    });

    const twinSkill = await tx.twinSkill.create({
      data: {
        twinId: twin.id,
        skillId: skillRow.id,
        score: s.score,
        targetBenchmark: s.targetBenchmark,
        verificationStatus: s.verificationStatus,
        confidence: s.confidence,
      },
    });

    const artifactIds = artifactsByDomain[s.domain] ?? [resumeArtifact.id];
    for (const artifactId of artifactIds) {
      await tx.skillEvidenceLink.create({
        data: {
          twinSkillId: twinSkill.id,
          artifactId,
          weight: 1.0,
        },
      });
    }
  }

  // Coding + Workplace submissions linked to catalog challenges
  const codingChallenge = await tx.assessmentChallenge.findUnique({
    where: { slug: "lru-cache-ttl" },
    select: { id: true },
  });
  if (codingChallenge) {
    await tx.submission.create({
      data: {
        userId,
        challengeId: codingChallenge.id,
        language: "typescript",
        code: `class LRUCacheWithTTL {\n  private capacity: number;\n  private cache: Map<number, { val: number; exp: number }>;\n  constructor(capacity: number) { this.capacity = capacity; this.cache = new Map(); }\n  get(key: number, timestamp: number): number {\n    const item = this.cache.get(key);\n    if (!item) return -1;\n    if (timestamp >= item.exp) { this.cache.delete(key); return -1; }\n    this.cache.delete(key); this.cache.set(key, item);\n    return item.val;\n  }\n  put(key: number, value: number, ttl: number, timestamp: number): void {\n    for (const [k, v] of this.cache) { if (timestamp >= v.exp) this.cache.delete(k); }\n    this.cache.delete(key);\n    if (this.cache.size >= this.capacity) {\n      const lru = this.cache.keys().next().value;\n      if (lru !== undefined) this.cache.delete(lru);\n    }\n    this.cache.set(key, { val: value, exp: timestamp + ttl });\n  }\n}`,
        passedCount: 4,
        totalCount: 4,
        codeQualityScore: 91,
        timeComplexity: "O(1) avg",
        spaceComplexity: "O(n)",
        aiFeedback:
          "Clean Map insertion-order LRU maintenance paired with explicit expiry cleanup before capacity eviction.",
        status: "passed",
        createdAt: new Date(now - 5 * dayMs),
      },
    });
  }

  const workplaceChallenge = await tx.assessmentChallenge.findUnique({
    where: { slug: "api-gateway-latency-triage" },
    select: { id: true },
  });
  if (workplaceChallenge) {
    await tx.submission.create({
      data: {
        userId,
        challengeId: workplaceChallenge.id,
        language: "workplace",
        code: JSON.stringify({
          architectureChoice:
            "Introduce per-dependency circuit breakers with a strict 10% retry budget and bulkhead thread/connection pools at the gateway edge.",
          tradeoffs:
            "Shedding non-critical requests under overload preserves core checkout SLA while requiring idempotency keys and jittered backoff on edge clients.",
          executionPlan:
            "Disable double-layer SDK+proxy retries first, deploy deadline propagation headers across services, verify via canary load replay against p99 SLOs.",
        }),
        passedCount: 3,
        totalCount: 3,
        codeQualityScore: 88,
        timeComplexity: "Rubric Evaluation",
        spaceComplexity: "3/3 Criteria",
        aiFeedback:
          "Strong containment sequencing: eliminated 9x retry amplification immediately and paired bulkhead limits with explicit p99 rollback gates.",
        status: "passed",
        createdAt: new Date(now - 3 * dayMs),
      },
    });
  }

  // Completed AI Interview Sessions + Transcripts
  await tx.interviewSession.create({
    data: {
      userId,
      targetRole: "Senior Full-Stack Engineer",
      difficulty: "Hard",
      durationMinutes: 30,
      category: "System Design",
      status: "completed",
      overallScore: 86,
      technicalAccuracy: 88,
      communicationScore: 85,
      problemSolvingScore: 86,
      strengths: [
        "Clear separation of hot-path cache consistency vs durable PostgreSQL invariants",
        "Explicit discussion of fail-closed security boundaries and tail latency",
      ],
      improvements: [
        "Quantify multi-region read-replica lag budgets earlier in design walkthroughs",
      ],
      recommendedSteps:
        "Complete the Kubernetes rollout guardrails task and run another distributed tracing drill.",
      createdAt: new Date(now - 7 * dayMs),
      updatedAt: new Date(now - 7 * dayMs),
      turns: {
        create: [
          {
            speaker: "aria",
            content:
              "Let's design a multi-tenant assessment execution pipeline. How do you isolate untrusted code runs while keeping API latency predictable?",
            createdAt: new Date(now - 7 * dayMs + 10_000),
          },
          {
            speaker: "candidate",
            content:
              "I offload execution out-of-process to ephemeral network-disabled containers behind a signed internal gateway, capping CPU, memory, PIDs, and concurrency with fail-closed timeouts.",
            createdAt: new Date(now - 7 * dayMs + 45_000),
          },
          {
            speaker: "aria",
            content:
              "Strong boundary choice. What happens under burst submission load when sandbox workers saturate?",
            createdAt: new Date(now - 7 * dayMs + 80_000),
          },
          {
            speaker: "candidate",
            content:
              "We enforce distributed per-user rate limits and bounded worker queues with explicit 429/503 Retry-After backpressure so web tier workers remain healthy.",
            createdAt: new Date(now - 7 * dayMs + 120_000),
          },
        ],
      },
    },
  });

  await tx.interviewSession.create({
    data: {
      userId,
      targetRole: "Senior Full-Stack Engineer",
      difficulty: "Medium",
      durationMinutes: 20,
      category: "Backend & APIs",
      status: "completed",
      overallScore: 82,
      technicalAccuracy: 83,
      communicationScore: 81,
      problemSolvingScore: 82,
      strengths: [
        "Solid atomic SQL UPSERT concurrency reasoning for shared counters",
      ],
      improvements: [
        "Cover index bloat and periodic bucket pruning strategies upfront",
      ],
      recommendedSteps:
        "Practice SQL explain-plan tuning under high lock contention.",
      createdAt: new Date(now - 2 * dayMs),
      updatedAt: new Date(now - 2 * dayMs),
      turns: {
        create: [
          {
            speaker: "aria",
            content:
              "How would you prevent race conditions when resetting a shared PostgreSQL rate-limit window concurrently?",
            createdAt: new Date(now - 2 * dayMs + 10_000),
          },
          {
            speaker: "candidate",
            content:
              "Use a single-statement INSERT ... ON CONFLICT DO UPDATE driven by PostgreSQL's server NOW() clock rather than read-modify-write in application memory.",
            createdAt: new Date(now - 2 * dayMs + 50_000),
          },
        ],
      },
    },
  });

  // Career Roadmap + Milestones + Tasks
  await tx.careerRoadmap.create({
    data: {
      userId,
      targetRole: "Senior Full-Stack Engineer",
      estimatedWeeks: 6,
      weeklyHours: 8,
      milestones: {
        create: [
          {
            orderIndex: 1,
            timeframe: "Weeks 1–2",
            title: "Deterministic Algorithms & Caching Foundations",
            description:
              "Validate O(1) memory-bounded cache eviction and TTL invariance inside Coding Arena.",
            status: "completed",
            resources: [
              {
                title: "LRU Cache with TTL Challenge",
                duration: "25 mins",
                href: "/arena",
                kind: "arena",
              },
            ],
            tasks: {
              create: [
                {
                  title: "Pass all 4 LRU Cache with TTL sandbox assertions",
                  completed: true,
                },
                {
                  title: "Review Big-O memory & TTL edge-case critique",
                  completed: true,
                },
              ],
            },
          },
          {
            orderIndex: 2,
            timeframe: "Weeks 3–4",
            title: "Cloud Containers & Rollout Guardrails",
            description:
              "Close the Cloud & DevOps skill gap (68% -> 75% target benchmark) with container hardening drills.",
            status: "in_progress",
            resources: [
              {
                title: "API Gateway Latency Triage Simulation",
                duration: "20 mins",
                href: "/assessments",
                kind: "assessment",
              },
            ],
            tasks: {
              create: [
                {
                  title: "Complete gateway retry-storm architecture memo",
                  completed: true,
                },
                {
                  title: "Audit non-root read-only container runtime limits",
                  completed: false,
                },
                {
                  title: "Simulate canary rollback threshold check in Interview",
                  completed: false,
                },
              ],
            },
          },
          {
            orderIndex: 3,
            timeframe: "Weeks 5–6",
            title: "Principal-Level Reliability & Observability Proof",
            description:
              "Synthesize end-to-end readiness telemetry above 88% across all 6 Digital Twin domains.",
            status: "upcoming",
            resources: [
              {
                title: "Aria Architecture Deep Dive",
                duration: "30 mins",
                href: "/interview",
                kind: "interview",
              },
            ],
            tasks: {
              create: [
                {
                  title: "Complete JWT Key Rotation workplace scenario",
                  completed: false,
                },
                {
                  title: "Run follow-up Aria technical interview session",
                  completed: false,
                },
              ],
            },
          },
        ],
      },
    },
  });

  // Longitudinal activity events so growth trend charts render cleanly
  const events = [
    {
      kind: "evidence_added",
      title: "Sample Resume & Portfolio Seeded",
      description: "Extracted 6 core technical capabilities from fictional resume.",
      scoreDelta: 62,
      daysAgo: 18,
    },
    {
      kind: "github_synced",
      title: "Sample Repositories Indexed (2)",
      description: "Indexed streamline-kv and pg-outbox-relay engineering evidence.",
      scoreDelta: 8,
      daysAgo: 14,
    },
    {
      kind: "interview_completed",
      title: "Aria System Design Evaluation: 86%",
      description: "Verified fail-closed execution and backpressure architecture.",
      scoreDelta: 5,
      daysAgo: 7,
    },
    {
      kind: "assessment_passed",
      title: "Coding Arena Passed: LRU Cache with TTL",
      description: "4/4 sandbox test cases passed • Quality Score 91/100.",
      scoreDelta: 4,
      daysAgo: 5,
    },
    {
      kind: "workplace_passed",
      title: "Workplace Simulation Graded: API Gateway Triage",
      description: "3/3 architecture rubric dimensions passed (88/100).",
      scoreDelta: 3,
      daysAgo: 3,
    },
    {
      kind: "interview_completed",
      title: "Aria Backend Concurrency Evaluation: 82%",
      description: "Validated PostgreSQL atomic UPSERT window semantics.",
      scoreDelta: 2,
      daysAgo: 2,
    },
  ];

  for (const ev of events) {
    await tx.twinActivityEvent.create({
      data: {
        userId,
        kind: ev.kind,
        title: ev.title,
        description: ev.description,
        scoreDelta: ev.scoreDelta,
        createdAt: new Date(now - ev.daysAgo * dayMs),
      },
    });
  }
}

export async function ensureJudgeDemoAccount() {
  const email = resolveJudgeDemoEmail();
  await ensureChallengesSeeded();

  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`capabl-judge-demo:${email}`}))`;

    const existing = await tx.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        isDemo: true,
        role: true,
        _count: {
          select: {
            digitalTwins: true,
            evidenceArtifacts: true,
            roadmaps: true,
          },
        },
      },
    });

    if (existing) {
      if (!existing.isDemo) {
        throw new Error(
          `JUDGE_DEMO_EMAIL (${email}) belongs to a non-demo user account and cannot be used for demo access.`
        );
      }

      if (existing.role !== "judge_demo") {
        await tx.user.update({
          where: { id: existing.id },
          data: { role: "judge_demo" },
        });
      }

      if (
        existing._count.digitalTwins === 0 ||
        existing._count.evidenceArtifacts === 0 ||
        existing._count.roadmaps === 0
      ) {
        await clearDemoDomainRecords(tx, existing.id);
        await populateJudgeDemoWorkspace(tx, existing.id);
      }

      return { id: existing.id, email: existing.email, role: "judge_demo", isDemo: true };
    }

    const created = await tx.user.create({
      data: {
        email,
        passwordHash: null,
        githubConnectedAt: new Date(),
        resumeParsedAt: new Date(),
        ...DEMO_PROFILE_DEFAULTS,
        selectedSkills: [...DEMO_PROFILE_DEFAULTS.selectedSkills],
      },
      select: { id: true, email: true, role: true, isDemo: true },
    });

    await populateJudgeDemoWorkspace(tx, created.id);
    return created;
  });
}

async function clearDemoDomainRecords(
  tx: Prisma.TransactionClient,
  userId: string
): Promise<void> {
  await tx.skillEvidenceLink.deleteMany({
    where: { artifact: { userId } },
  });
  await tx.evidenceArtifact.deleteMany({ where: { userId } });
  await tx.twinSkill.deleteMany({ where: { twin: { userId } } });
  await tx.digitalTwin.deleteMany({ where: { userId } });
  await tx.submission.deleteMany({ where: { userId } });
  await tx.interviewTurn.deleteMany({ where: { session: { userId } } });
  await tx.interviewSession.deleteMany({ where: { userId } });
  await tx.milestoneTask.deleteMany({
    where: { milestone: { roadmap: { userId } } },
  });
  await tx.roadmapMilestone.deleteMany({ where: { roadmap: { userId } } });
  await tx.careerRoadmap.deleteMany({ where: { userId } });
  await tx.twinActivityEvent.deleteMany({ where: { userId } });
}

export async function resetJudgeDemoData(userId: string) {
  await ensureChallengesSeeded();

  return db.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, isDemo: true, role: true },
    });

    if (!target || !target.isDemo || target.role !== "judge_demo") {
      throw new Error("Reset is restricted exclusively to the Judge Demo account.");
    }

    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`capabl-judge-demo:${target.email}`}))`;

    await clearDemoDomainRecords(tx, target.id);

    await tx.user.update({
      where: { id: target.id },
      data: {
        ...DEMO_PROFILE_DEFAULTS,
        selectedSkills: [...DEMO_PROFILE_DEFAULTS.selectedSkills],
        githubConnectedAt: new Date(),
        resumeParsedAt: new Date(),
      },
    });

    await populateJudgeDemoWorkspace(tx, target.id);

    return {
      reset: true,
      userId: target.id,
      email: target.email,
      resetAt: new Date().toISOString(),
    };
  });
}
