import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { SandboxTestCase } from "@/lib/sandbox/runner";

export interface CodingChallengeSeed {
  slug: string;
  title: string;
  kind: "coding";
  difficulty: "Medium" | "Hard";
  prompt: string;
  constraints: {
    domain: string;
    skillSlug: string;
    skillName: string;
    requirements: string[];
    limits: string[];
    example: string;
    estimatedMinutes: number;
  };
  testCases: SandboxTestCase[];
  starterCode: Record<string, string>;
}

export interface WorkplaceScenarioSeed {
  slug: string;
  title: string;
  kind: "workplace";
  difficulty: "Medium" | "Hard";
  prompt: string;
  constraints: {
    domain: string;
    skillSlug: string;
    skillName: string;
    stakeholder: string;
    contextBullets: string[];
    rubricCriteria: Array<{ name: string; weight: number; guidance: string }>;
    estimatedMinutes: number;
  };
  testCases: Array<{ id: string; criterion: string; keywords: string[] }>;
  starterCode: {
    architectureChoice: string;
    tradeoffs: string;
    executionPlan: string;
  };
}

export const CODING_CHALLENGES_SEED: CodingChallengeSeed[] = [
  {
    slug: "lru-cache-ttl",
    title: "LRU Cache with TTL",
    kind: "coding",
    difficulty: "Hard",
    prompt:
      "Design and implement LRUCacheWithTTL supporting Least Recently Used eviction alongside per-entry Time-To-Live (TTL) expiration evaluated against explicit timestamps.",
    constraints: {
      domain: "Systems",
      skillSlug: "systems-architecture",
      skillName: "Data Structures & Caching",
      requirements: [
        "get(key, timestamp): return cached value if present and not expired (timestamp < createdAt + ttl); otherwise delete and return -1.",
        "put(key, value, ttl, timestamp): insert or update key with expiry timestamp + ttl, evicting LRU valid key if capacity exceeded.",
        "Maintain O(1) average time complexity for both get and put.",
      ],
      limits: ["1 <= capacity <= 10^4", "0 < ttl <= 10^6", "Strict O(1) ops"],
      example:
        "const cache = new LRUCacheWithTTL(2);\ncache.put(1, 100, 5, 0);\ncache.put(2, 200, 10, 1);\ncache.get(1, 6); // -1 (expired)\ncache.get(2, 6); // 200",
      estimatedMinutes: 25,
    },
    testCases: [
      {
        id: "lru-1",
        name: "Case 1: TTL Expiration & Valid Lookup",
        expression:
          "const c = new LRUCacheWithTTL(2); c.put(1, 100, 5, 0); c.put(2, 200, 10, 1); return [c.get(1, 6), c.get(2, 6)];",
        expected: [-1, 200],
      },
      {
        id: "lru-2",
        name: "Case 2: LRU Eviction Order",
        expression:
          "const c = new LRUCacheWithTTL(2); c.put(1, 10, 100, 0); c.put(2, 20, 100, 1); c.get(1, 2); c.put(3, 30, 100, 3); return [c.get(1, 4), c.get(2, 4), c.get(3, 4)];",
        expected: [10, -1, 30],
      },
      {
        id: "lru-3",
        name: "Case 3: Update Refreshes Expiry & Recency",
        expression:
          "const c = new LRUCacheWithTTL(1); c.put(1, 10, 5, 0); c.put(1, 99, 10, 4); return c.get(1, 8);",
        expected: 99,
      },
      {
        id: "lru-4",
        name: "Case 4: Expired Entry Frees Capacity Before Eviction",
        hidden: true,
        expression:
          "const c = new LRUCacheWithTTL(2); c.put(1, 10, 2, 0); c.put(2, 20, 50, 1); c.put(3, 30, 50, 5); return [c.get(1, 5), c.get(2, 5), c.get(3, 5)];",
        expected: [-1, 20, 30],
      },
    ],
    starterCode: {
      typescript: `class LRUCacheWithTTL {
  private capacity: number;
  private cache: Map<number, { val: number; exp: number }>;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.cache = new Map();
  }

  get(key: number, timestamp: number): number {
    // TODO: Return value if unexpired and refresh LRU position; else -1
    return -1;
  }

  put(key: number, value: number, ttl: number, timestamp: number): void {
    // TODO: Purge expired items, update or insert, evict LRU if full
  }
}`,
      javascript: `class LRUCacheWithTTL {
  constructor(capacity) {
    this.capacity = capacity;
    this.cache = new Map();
  }

  get(key, timestamp) {
    return -1;
  }

  put(key, value, ttl, timestamp) {
  }
}`,
      python: `class LRUCacheWithTTL:
    def __init__(self, capacity: int):
        self.capacity = capacity
        self.cache = {}

    def get(self, key: int, timestamp: int) -> int:
        return -1

    def put(self, key: int, value: int, ttl: int, timestamp: int) -> None:
        pass`,
      go: `package main

type LRUCacheWithTTL struct {
    capacity int
}

func NewLRUCacheWithTTL(capacity int) *LRUCacheWithTTL {
    return &LRUCacheWithTTL{capacity: capacity}
}`,
    },
  },
  {
    slug: "rate-limiter-bucket",
    title: "Token Bucket Rate Limiter",
    kind: "coding",
    difficulty: "Medium",
    prompt:
      "Implement a deterministic TokenBucketLimiter supporting burst capacity and continuous token refill per elapsed second.",
    constraints: {
      domain: "Backend",
      skillSlug: "backend-api-engineering",
      skillName: "API & Distributed Rate Limiting",
      requirements: [
        "constructor(capacity, refillRatePerSec): starts full with capacity tokens at t=0.",
        "allowRequest(clientId, timestampSec, cost=1): refills elapsed tokens capped at capacity, consumes cost if available and returns true; else false.",
      ],
      limits: ["capacity >= 1", "refillRatePerSec > 0", "O(1) per request"],
      example:
        "const rl = new TokenBucketLimiter(2, 1);\nrl.allowRequest('u1', 0); // true\nrl.allowRequest('u1', 0); // true\nrl.allowRequest('u1', 0); // false\nrl.allowRequest('u1', 1); // true",
      estimatedMinutes: 20,
    },
    testCases: [
      {
        id: "rl-1",
        name: "Case 1: Burst Allowance & Exhaustion",
        expression:
          "const rl = new TokenBucketLimiter(2, 1); return [rl.allowRequest('a', 0), rl.allowRequest('a', 0), rl.allowRequest('a', 0)];",
        expected: [true, true, false],
      },
      {
        id: "rl-2",
        name: "Case 2: Continuous Refill Over Time",
        expression:
          "const rl = new TokenBucketLimiter(2, 1); rl.allowRequest('a', 0); rl.allowRequest('a', 0); return [rl.allowRequest('a', 0.5), rl.allowRequest('a', 1.0)];",
        expected: [false, true],
      },
      {
        id: "rl-3",
        name: "Case 3: Independent Client Buckets",
        expression:
          "const rl = new TokenBucketLimiter(1, 0.5); return [rl.allowRequest('a', 0), rl.allowRequest('b', 0), rl.allowRequest('a', 0)];",
        expected: [true, true, false],
      },
    ],
    starterCode: {
      typescript: `class TokenBucketLimiter {
  private capacity: number;
  private refillRatePerSec: number;
  private buckets: Map<string, { tokens: number; lastTs: number }>;

  constructor(capacity: number, refillRatePerSec: number) {
    this.capacity = capacity;
    this.refillRatePerSec = refillRatePerSec;
    this.buckets = new Map();
  }

  allowRequest(clientId: string, timestampSec: number, cost = 1): boolean {
    // TODO: Compute refilled tokens and allow or reject request
    return false;
  }
}`,
      javascript: `class TokenBucketLimiter {
  constructor(capacity, refillRatePerSec) {
    this.capacity = capacity;
    this.refillRatePerSec = refillRatePerSec;
    this.buckets = new Map();
  }

  allowRequest(clientId, timestampSec, cost = 1) {
    return false;
  }
}`,
      python: `class TokenBucketLimiter:
    def __init__(self, capacity: float, refill_rate_per_sec: float):
        self.capacity = capacity
        self.refill_rate = refill_rate_per_sec`,
      go: `package main

type TokenBucketLimiter struct {
    capacity int
}`,
    },
  },
  {
    slug: "dependency-cycle-detector",
    title: "Service Dependency Cycle Detector",
    kind: "coding",
    difficulty: "Medium",
    prompt:
      "Given a directed microservice dependency graph edges as [service, dependsOn] pairs, implement hasCircularDependency(edges) returning true if any cyclic dependency exists.",
    constraints: {
      domain: "Architecture",
      skillSlug: "system-design",
      skillName: "Graph Algorithms & Architecture",
      requirements: [
        "Return true if the directed graph contains any cycle (including self-loops).",
        "Handle disconnected components and up to 10^4 edges in O(V + E) time.",
      ],
      limits: ["0 <= edges.length <= 10^4", "O(V + E) time"],
      example:
        "hasCircularDependency([['api', 'auth'], ['auth', 'db']]) // false\nhasCircularDependency([['a', 'b'], ['b', 'a']]) // true",
      estimatedMinutes: 15,
    },
    testCases: [
      {
        id: "dep-1",
        name: "Case 1: Acyclic DAG",
        expression:
          "return hasCircularDependency([['gateway', 'auth'], ['auth', 'users'], ['gateway', 'orders']]);",
        expected: false,
      },
      {
        id: "dep-2",
        name: "Case 2: Indirect 3-Node Cycle",
        expression:
          "return hasCircularDependency([['a', 'b'], ['b', 'c'], ['c', 'a']]);",
        expected: true,
      },
      {
        id: "dep-3",
        name: "Case 3: Self-Loop & Disconnected",
        expression:
          "return hasCircularDependency([['x', 'y'], ['z', 'z']]);",
        expected: true,
      },
    ],
    starterCode: {
      typescript: `function hasCircularDependency(edges: [string, string][]): boolean {
  // TODO: Detect cycles via DFS 3-color states or Kahn's topological sort
  return false;
}`,
      javascript: `function hasCircularDependency(edges) {
  return false;
}`,
      python: `def has_circular_dependency(edges: list[tuple[str, str]]) -> bool:
    return False`,
      go: `package main

func HasCircularDependency(edges [][2]string) bool {
    return false
}`,
    },
  },
];

export const WORKPLACE_SCENARIOS_SEED: WorkplaceScenarioSeed[] = [
  {
    slug: "database-sharding-incident",
    title: "Hot-Partition PostgreSQL Incident & Sharding Migration",
    kind: "workplace",
    difficulty: "Hard",
    prompt:
      "Your multi-tenant B2B analytics platform hits 98% CPU on the primary PostgreSQL instance during peak hours because one enterprise tenant generates 45% of write volume and event queries lack tenant-scoped partitioning.",
    constraints: {
      domain: "Backend",
      skillSlug: "postgresql",
      skillName: "PostgreSQL & Distributed Data",
      stakeholder: "VP of Engineering & SRE Lead",
      contextBullets: [
        "Single 3.2TB PostgreSQL 16 primary with 2 read replicas; p99 query latency spiked from 45ms to 2,400ms.",
        "Zero downtime window permitted for write traffic; GDPR requires clean tenant data deletion.",
        "Team consists of 4 backend engineers over a 3-week stabilization milestone.",
      ],
      rubricCriteria: [
        {
          name: "Root-Cause & Partition Strategy",
          weight: 35,
          guidance:
            "Immediate mitigation (read-replica routing, index/connection pooling, noisy-neighbor rate limits) plus composite/tenant sharding key choice.",
        },
        {
          name: "Trade-off & Risk Analysis",
          weight: 35,
          guidance:
            "Cross-shard join avoidance, hot-tenant skew isolation, connection exhaustion, and PgBouncer / dual-write consistency risks.",
        },
        {
          name: "Zero-Downtime Rollout Plan",
          weight: 30,
          guidance:
            "Dual-write / CDC backfill, shadow-read verification, feature-flagged cutover, and instant rollback path.",
        },
      ],
      estimatedMinutes: 25,
    },
    testCases: [
      {
        id: "w1",
        criterion: "Mitigation & Partition Key",
        keywords: ["pgbouncer", "partition", "shard", "tenant", "index", "replica", "rate limit"],
      },
      {
        id: "w2",
        criterion: "Trade-offs & Skew Isolation",
        keywords: ["skew", "join", "consistency", "latency", "connection", "deadlock", "cost"],
      },
      {
        id: "w3",
        criterion: "Zero-Downtime Migration & Rollback",
        keywords: ["dual-write", "backfill", "shadow", "rollback", "cdc", "canary", "monitor"],
      },
    ],
    starterCode: {
      architectureChoice: "",
      tradeoffs: "",
      executionPlan: "",
    },
  },
  {
    slug: "api-gateway-latency-triage",
    title: "Cascading Retry Storm & API Gateway Latency Triage",
    kind: "workplace",
    difficulty: "Medium",
    prompt:
      "Following a downstream billing microservice slow-down, the API gateway queued threads and triggered exponential client retries across 12 services, degrading checkout availability from 99.95% to 84%.",
    constraints: {
      domain: "Architecture",
      skillSlug: "system-design",
      skillName: "Resilient Systems & Incident Response",
      stakeholder: "Principal Architect & Incident Commander",
      contextBullets: [
        "Automatic 3x retries exist at both client SDK and gateway proxy layers (9x amplification).",
        "No circuit breakers or deadline propagation exist between upstream and billing service.",
        "Need immediate blast-radius containment and durable architecture guardrails.",
      ],
      rubricCriteria: [
        {
          name: "Containment & Circuit Breaking",
          weight: 35,
          guidance:
            "Disable retry amplification, enforce circuit breaker + bulkhead isolation + graceful fallback.",
        },
        {
          name: "Timeout & Backpressure Trade-offs",
          weight: 35,
          guidance:
            "Deadline propagation, jittered exponential backoff, retry budgets, and idempotency guarantees.",
        },
        {
          name: "Observability & Rollout Verification",
          weight: 30,
          guidance:
            "p95/p99 SLIs, queue saturation alerts, chaos/load replay verification before closing incident.",
        },
      ],
      estimatedMinutes: 20,
    },
    testCases: [
      {
        id: "w1",
        criterion: "Retry Amplification Containment",
        keywords: ["circuit breaker", "retry", "bulkhead", "timeout", "shed", "fallback"],
      },
      {
        id: "w2",
        criterion: "Backpressure & Idempotency",
        keywords: ["jitter", "backoff", "idempoten", "deadline", "budget", "queue"],
      },
      {
        id: "w3",
        criterion: "Observability & Verification",
        keywords: ["telemetry", "alert", "p99", "slo", "canary", "rollback", "load test"],
      },
    ],
    starterCode: {
      architectureChoice: "",
      tradeoffs: "",
      executionPlan: "",
    },
  },
  {
    slug: "zero-downtime-auth-rotation",
    title: "Zero-Downtime JWT Key Rotation & Session Revocation RFC",
    kind: "workplace",
    difficulty: "Medium",
    prompt:
      "Security audit requires migrating signing keys from a static symmetric secret to asymmetric RS256/EdDSA JWKS rotation while adding immediate compromise revocation without logging out active users.",
    constraints: {
      domain: "Frontend",
      skillSlug: "typescript",
      skillName: "Auth Security & TypeScript Systems",
      stakeholder: "Security Lead & Platform Team",
      contextBullets: [
        "120k daily active sessions via HTTP-only cookies plus stateless API gateway verification.",
        "Revocation SLA under 30 seconds required for compromised tokens.",
      ],
      rubricCriteria: [
        {
          name: "Key Rotation & JWKS Design",
          weight: 35,
          guidance:
            "kid header versioning, overlapping public verification keys, short-lived access + rotating refresh tokens.",
        },
        {
          name: "Revocation & Security Trade-offs",
          weight: 35,
          guidance:
            "Redis/DB revocation list vs pure stateless JWT latency/availability trade-off, CSRF & cookie security.",
        },
        {
          name: "Safe Rollout Sequence",
          weight: 30,
          guidance:
            "Verify-both phase before dual-signing switch, key retirement TTL, and audit logging.",
        },
      ],
      estimatedMinutes: 20,
    },
    testCases: [
      {
        id: "w1",
        criterion: "JWKS & Key Versioning",
        keywords: ["jwks", "kid", "asymmetric", "rotation", "refresh", "ttl"],
      },
      {
        id: "w2",
        criterion: "Revocation Trade-offs",
        keywords: ["revocation", "redis", "stateless", "httponly", "csrf", "trade-off"],
      },
      {
        id: "w3",
        criterion: "Phased Cutover & Audit",
        keywords: ["dual", "verify", "phase", "audit", "rollback", "monitor"],
      },
    ],
    starterCode: {
      architectureChoice: "",
      tradeoffs: "",
      executionPlan: "",
    },
  },
];

export async function ensureChallengesSeeded(): Promise<void> {
  const all = [...CODING_CHALLENGES_SEED, ...WORKPLACE_SCENARIOS_SEED];
  for (const item of all) {
    await db.assessmentChallenge.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        kind: item.kind,
        difficulty: item.difficulty,
        prompt: item.prompt,
        constraints: item.constraints as unknown as Prisma.InputJsonValue,
        testCases: item.testCases as unknown as Prisma.InputJsonValue,
        starterCode: item.starterCode as unknown as Prisma.InputJsonValue,
      },
      create: {
        slug: item.slug,
        title: item.title,
        kind: item.kind,
        difficulty: item.difficulty,
        prompt: item.prompt,
        constraints: item.constraints as unknown as Prisma.InputJsonValue,
        testCases: item.testCases as unknown as Prisma.InputJsonValue,
        starterCode: item.starterCode as unknown as Prisma.InputJsonValue,
      },
    });
  }
}
