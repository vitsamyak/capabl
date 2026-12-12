import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { SandboxTestCase } from "@/lib/sandbox/runner";

export interface CodingChallengeSeed {
  slug: string;
  title: string;
  kind: "coding";
  difficulty: "Easy" | "Medium" | "Hard";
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
  difficulty: "Easy" | "Medium" | "Hard";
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
    slug: "valid-config-brackets",
    title: "Balanced Config Delimiters",
    kind: "coding",
    difficulty: "Easy",
    prompt:
      "Write hasBalancedDelimiters(input) that verifies whether every bracket/brace delimiter ('()', '[]', '{}') in a configuration string opens and closes in valid nested order while ignoring regular characters.",
    constraints: {
      domain: "Frontend",
      skillSlug: "algorithms-data-structures",
      skillName: "Core Algorithms & Parsing",
      requirements: [
        "Ignore non-bracket characters (letters, numbers, spaces, punctuation).",
        "Return true if every opening delimiter matches the most recent unclosed partner; otherwise false.",
      ],
      limits: ["Time: O(n)", "Space: O(n)", "Length up to 50,000 characters"],
      example:
        "hasBalancedDelimiters('env={api:[v1,v2]}') -> true\nhasBalancedDelimiters('([)]') -> false",
      estimatedMinutes: 12,
    },
    testCases: [
      {
        id: "vb-1",
        name: "Case 1: Nested Config Expressions",
        expression:
          "return [hasBalancedDelimiters('env={api:[v1,(ok)]}'), hasBalancedDelimiters('')];",
        operations: [
          { op: "fn", fnName: "hasBalancedDelimiters", args: ["env={api:[v1,(ok)]}"] },
          { op: "fn", fnName: "hasBalancedDelimiters", args: [""] },
        ],
        expected: [true, true],
      },
      {
        id: "vb-2",
        name: "Case 2: Mismatched Closing Order",
        expression:
          "return [hasBalancedDelimiters('([)]'), hasBalancedDelimiters('{[}')];",
        operations: [
          { op: "fn", fnName: "hasBalancedDelimiters", args: ["([)]"] },
          { op: "fn", fnName: "hasBalancedDelimiters", args: ["{[}"] },
        ],
        expected: [false, false],
      },
      {
        id: "vb-3",
        name: "Case 3: Trailing Unclosed & Stray Close (Hidden)",
        hidden: true,
        expression:
          "return [hasBalancedDelimiters('(((a)))'), hasBalancedDelimiters(']{}'), hasBalancedDelimiters('{[]')];",
        operations: [
          { op: "fn", fnName: "hasBalancedDelimiters", args: ["(((a)))"] },
          { op: "fn", fnName: "hasBalancedDelimiters", args: ["]{}"] },
          { op: "fn", fnName: "hasBalancedDelimiters", args: ["{[]"] },
        ],
        expected: [true, false, false],
      },
    ],
    starterCode: {
      c: `#include <stdbool.h>
#include <string.h>

bool has_balanced_delimiters(const char* input) {
    // TODO: Use a stack to verify matching '()', '[]', '{}'
    return false;
}`,
      cpp: `#include <string>
#include <stack>
using namespace std;

bool hasBalancedDelimiters(const string& input) {
    // TODO: Use a stack to verify matching '()', '[]', '{}'
    return false;
}`,
      java: `import java.util.*;

class Solution {
    public boolean hasBalancedDelimiters(String input) {
        // TODO: Use a stack to verify matching '()', '[]', '{}'
        return false;
    }
}`,
      typescript: `function hasBalancedDelimiters(input: string): boolean {
  // TODO: Use a stack to verify matching '()', '[]', '{}'
  return false;
}`,
      javascript: `function hasBalancedDelimiters(input) {
  // TODO: Use a stack to verify matching '()', '[]', '{}'
  return false;
}`,
      python: `def has_balanced_delimiters(text: str) -> bool:
    # TODO: Use a list stack to verify matching (), [], {}
    return False`,
      go: `package main

func HasBalancedDelimiters(input string) bool {
    // TODO: Verify matching (), [], {} delimiters
    return false
}`,
      rust: `pub fn has_balanced_delimiters(input: String) -> bool {
    // TODO: Use a Vec stack to verify matching '()', '[]', '{}'
    false
}`,
    },
  },
  {
    slug: "sliding-window-log-counter",
    title: "Rolling Window Event Counter",
    kind: "coding",
    difficulty: "Easy",
    prompt:
      "Implement RollingEventCounter keeping track of event timestamps and answering countRecent(timestampSec, windowSec) for events inside [timestampSec - windowSec + 1, timestampSec].",
    constraints: {
      domain: "Systems",
      skillSlug: "data-structures",
      skillName: "Queues & Sliding Windows",
      requirements: [
        "record(timestampSec): records a monotonic non-decreasing timestamp.",
        "countRecent(timestampSec, windowSec): prunes expired timestamps older than timestampSec - windowSec + 1 and returns remaining count.",
      ],
      limits: ["Amortized O(1) per call", "Timestamps arrive in non-decreasing order"],
      example:
        "const ec = new RollingEventCounter(); ec.record(1); ec.record(5); ec.countRecent(6, 5) // 2",
      estimatedMinutes: 15,
    },
    testCases: [
      {
        id: "sw-1",
        name: "Case 1: Inclusive Window Boundaries",
        className: "RollingEventCounter",
        expression:
          "const ec = new RollingEventCounter(); ec.record(1); ec.record(3); ec.record(6); return [ec.countRecent(6, 4), ec.countRecent(6, 6)];",
        operations: [
          { op: "init", args: [] },
          { op: "call", method: "record", args: [1], expectReturn: false },
          { op: "call", method: "record", args: [3], expectReturn: false },
          { op: "call", method: "record", args: [6], expectReturn: false },
          { op: "call", method: "countRecent", args: [6, 4] },
          { op: "call", method: "countRecent", args: [6, 6] },
        ],
        expected: [2, 3],
      },
      {
        id: "sw-2",
        name: "Case 2: Empty & Expired Windows (Hidden)",
        hidden: true,
        className: "RollingEventCounter",
        expression:
          "const ec = new RollingEventCounter(); const a = ec.countRecent(10, 5); ec.record(10); return [a, ec.countRecent(14, 5), ec.countRecent(15, 5)];",
        operations: [
          { op: "init", args: [] },
          { op: "call", method: "countRecent", args: [10, 5] },
          { op: "call", method: "record", args: [10], expectReturn: false },
          { op: "call", method: "countRecent", args: [14, 5] },
          { op: "call", method: "countRecent", args: [15, 5] },
        ],
        expected: [0, 1, 0],
      },
    ],
    starterCode: {
      c: `#include <stdlib.h>

typedef struct {
    long long* events;
    int head;
    int tail;
    int cap;
} RollingEventCounter;

RollingEventCounter* rolling_event_counter_create(void) {
    RollingEventCounter* c = (RollingEventCounter*)calloc(1, sizeof(RollingEventCounter));
    return c;
}

void rolling_event_counter_record(RollingEventCounter* c, long long timestamp_sec) {
    // TODO
    (void)c; (void)timestamp_sec;
}

long long rolling_event_counter_count_recent(RollingEventCounter* c, long long timestamp_sec, long long window_sec) {
    // TODO
    (void)c; (void)timestamp_sec; (void)window_sec;
    return 0;
}

void rolling_event_counter_free(RollingEventCounter* c) {
    if (c) { free(c->events); free(c); }
}`,
      cpp: `#include <deque>
using namespace std;

class RollingEventCounter {
    deque<long long> events;
public:
    RollingEventCounter() = default;

    void record(long long timestampSec) {
        // TODO
    }

    long long countRecent(long long timestampSec, long long windowSec) {
        // TODO
        return 0;
    }
};`,
      java: `import java.util.*;

class RollingEventCounter {
    private final Deque<Long> events = new ArrayDeque<>();

    public void record(long timestampSec) {
        // TODO
    }

    public long countRecent(long timestampSec, long windowSec) {
        // TODO
        return 0L;
    }
}`,
      typescript: `class RollingEventCounter {
  private events: number[] = [];

  record(timestampSec: number): void {
    // TODO
  }

  countRecent(timestampSec: number, windowSec: number): number {
    // TODO
    return 0;
  }
}`,
      javascript: `class RollingEventCounter {
  constructor() {
    this.events = [];
  }

  record(timestampSec) {
    // TODO
  }

  countRecent(timestampSec, windowSec) {
    // TODO
    return 0;
  }
}`,
      python: `from collections import deque

class RollingEventCounter:
    def __init__(self):
        self.events = deque()

    def record(self, timestamp_sec: int) -> None:
        pass

    def count_recent(self, timestamp_sec: int, window_sec: int) -> int:
        return 0`,
      go: `package main

type RollingEventCounter struct {
    events []int64
}

func NewRollingEventCounter() *RollingEventCounter {
    return &RollingEventCounter{}
}

func (c *RollingEventCounter) Record(timestampSec int64) {
}

func (c *RollingEventCounter) CountRecent(timestampSec int64, windowSec int64) int64 {
    return 0
}`,
      rust: `use std::collections::VecDeque;

pub struct RollingEventCounter {
    events: VecDeque<i64>,
}

impl RollingEventCounter {
    pub fn new() -> Self {
        Self { events: VecDeque::new() }
    }

    pub fn record(&mut self, _timestamp_sec: i64) {
        // TODO
    }

    pub fn count_recent(&mut self, _timestamp_sec: i64, _window_sec: i64) -> i64 {
        // TODO
        0
    }
}`,
    },
  },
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
        className: "LRUCacheWithTTL",
        expression:
          "const c = new LRUCacheWithTTL(2); c.put(1, 100, 5, 0); c.put(2, 200, 10, 1); return [c.get(1, 6), c.get(2, 6)];",
        operations: [
          { op: "init", args: [2] },
          { op: "call", method: "put", args: [1, 100, 5, 0], expectReturn: false },
          { op: "call", method: "put", args: [2, 200, 10, 1], expectReturn: false },
          { op: "call", method: "get", args: [1, 6] },
          { op: "call", method: "get", args: [2, 6] },
        ],
        expected: [-1, 200],
      },
      {
        id: "lru-2",
        name: "Case 2: LRU Eviction Order",
        className: "LRUCacheWithTTL",
        expression:
          "const c = new LRUCacheWithTTL(2); c.put(1, 10, 100, 0); c.put(2, 20, 100, 1); c.get(1, 2); c.put(3, 30, 100, 3); return [c.get(1, 4), c.get(2, 4), c.get(3, 4)];",
        operations: [
          { op: "init", args: [2] },
          { op: "call", method: "put", args: [1, 10, 100, 0], expectReturn: false },
          { op: "call", method: "put", args: [2, 20, 100, 1], expectReturn: false },
          { op: "call", method: "get", args: [1, 2], expectReturn: false },
          { op: "call", method: "put", args: [3, 30, 100, 3], expectReturn: false },
          { op: "call", method: "get", args: [1, 4] },
          { op: "call", method: "get", args: [2, 4] },
          { op: "call", method: "get", args: [3, 4] },
        ],
        expected: [10, -1, 30],
      },
      {
        id: "lru-3",
        name: "Case 3: Update Refreshes Expiry & Recency",
        className: "LRUCacheWithTTL",
        expression:
          "const c = new LRUCacheWithTTL(1); c.put(1, 10, 5, 0); c.put(1, 99, 10, 4); return c.get(1, 8);",
        operations: [
          { op: "init", args: [1] },
          { op: "call", method: "put", args: [1, 10, 5, 0], expectReturn: false },
          { op: "call", method: "put", args: [1, 99, 10, 4], expectReturn: false },
          { op: "call", method: "get", args: [1, 8] },
        ],
        expected: 99,
      },
      {
        id: "lru-4",
        name: "Case 4: Expired Entry Frees Capacity Before Eviction",
        hidden: true,
        className: "LRUCacheWithTTL",
        expression:
          "const c = new LRUCacheWithTTL(2); c.put(1, 10, 2, 0); c.put(2, 20, 50, 1); c.put(3, 30, 50, 5); return [c.get(1, 5), c.get(2, 5), c.get(3, 5)];",
        operations: [
          { op: "init", args: [2] },
          { op: "call", method: "put", args: [1, 10, 2, 0], expectReturn: false },
          { op: "call", method: "put", args: [2, 20, 50, 1], expectReturn: false },
          { op: "call", method: "put", args: [3, 30, 50, 5], expectReturn: false },
          { op: "call", method: "get", args: [1, 5] },
          { op: "call", method: "get", args: [2, 5] },
          { op: "call", method: "get", args: [3, 5] },
        ],
        expected: [-1, 20, 30],
      },
    ],
    starterCode: {
      c: `#include <stdlib.h>

typedef struct {
    int capacity;
} LRUCacheWithTTL;

LRUCacheWithTTL* lrucache_with_ttl_create(int capacity) {
    LRUCacheWithTTL* c = (LRUCacheWithTTL*)calloc(1, sizeof(LRUCacheWithTTL));
    c->capacity = capacity;
    return c;
}

long long lrucache_with_ttl_get(LRUCacheWithTTL* c, long long key, long long timestamp) {
    // TODO
    (void)c; (void)key; (void)timestamp;
    return -1;
}

void lrucache_with_ttl_put(LRUCacheWithTTL* c, long long key, long long value, long long ttl, long long timestamp) {
    // TODO
    (void)c; (void)key; (void)value; (void)ttl; (void)timestamp;
}

void lrucache_with_ttl_free(LRUCacheWithTTL* c) {
    free(c);
}`,
      cpp: `#include <list>
#include <unordered_map>
using namespace std;

class LRUCacheWithTTL {
    int capacity;
public:
    explicit LRUCacheWithTTL(int capacity) : capacity(capacity) {}

    long long get(long long key, long long timestamp) {
        // TODO: Return value if unexpired and refresh LRU position; else -1
        return -1;
    }

    void put(long long key, long long value, long long ttl, long long timestamp) {
        // TODO: Purge expired items, update or insert, evict LRU if full
    }
};`,
      java: `import java.util.*;

class LRUCacheWithTTL {
    private final int capacity;

    public LRUCacheWithTTL(int capacity) {
        this.capacity = capacity;
    }

    public long get(long key, long timestamp) {
        // TODO: Return value if unexpired and refresh LRU position; else -1
        return -1L;
    }

    public void put(long key, long value, long ttl, long timestamp) {
        // TODO: Purge expired items, update or insert, evict LRU if full
    }
}`,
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
}

func (c *LRUCacheWithTTL) Get(key int64, timestamp int64) int64 {
    return -1
}

func (c *LRUCacheWithTTL) Put(key int64, value int64, ttl int64, timestamp int64) {
}`,
      rust: `pub struct LRUCacheWithTTL {
    capacity: usize,
}

impl LRUCacheWithTTL {
    pub fn new(capacity: usize) -> Self {
        Self { capacity }
    }

    pub fn get(&mut self, _key: i64, _timestamp: i64) -> i64 {
        -1
    }

    pub fn put(&mut self, _key: i64, _value: i64, _ttl: i64, _timestamp: i64) {
    }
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
        className: "TokenBucketLimiter",
        expression:
          "const rl = new TokenBucketLimiter(2, 1); return [rl.allowRequest('a', 0), rl.allowRequest('a', 0), rl.allowRequest('a', 0)];",
        operations: [
          { op: "init", args: [2, 1] },
          { op: "call", method: "allowRequest", args: ["a", 0, 1] },
          { op: "call", method: "allowRequest", args: ["a", 0, 1] },
          { op: "call", method: "allowRequest", args: ["a", 0, 1] },
        ],
        expected: [true, true, false],
      },
      {
        id: "rl-2",
        name: "Case 2: Continuous Refill Over Time",
        className: "TokenBucketLimiter",
        expression:
          "const rl = new TokenBucketLimiter(2, 1); rl.allowRequest('a', 0); rl.allowRequest('a', 0); return [rl.allowRequest('a', 0.5), rl.allowRequest('a', 1.0)];",
        operations: [
          { op: "init", args: [2, 1] },
          { op: "call", method: "allowRequest", args: ["a", 0, 1], expectReturn: false },
          { op: "call", method: "allowRequest", args: ["a", 0, 1], expectReturn: false },
          { op: "call", method: "allowRequest", args: ["a", 0.5, 1] },
          { op: "call", method: "allowRequest", args: ["a", 1.0, 1] },
        ],
        expected: [false, true],
      },
      {
        id: "rl-3",
        name: "Case 3: Independent Client Buckets",
        className: "TokenBucketLimiter",
        expression:
          "const rl = new TokenBucketLimiter(1, 0.5); return [rl.allowRequest('a', 0), rl.allowRequest('b', 0), rl.allowRequest('a', 0)];",
        operations: [
          { op: "init", args: [1, 0.5] },
          { op: "call", method: "allowRequest", args: ["a", 0, 1] },
          { op: "call", method: "allowRequest", args: ["b", 0, 1] },
          { op: "call", method: "allowRequest", args: ["a", 0, 1] },
        ],
        expected: [true, true, false],
      },
    ],
    starterCode: {
      c: `#include <stdbool.h>
#include <stdlib.h>

typedef struct {
    double capacity;
    double refill_rate_per_sec;
} TokenBucketLimiter;

TokenBucketLimiter* token_bucket_limiter_create(double capacity, double refill_rate_per_sec) {
    TokenBucketLimiter* rl = (TokenBucketLimiter*)calloc(1, sizeof(TokenBucketLimiter));
    rl->capacity = capacity;
    rl->refill_rate_per_sec = refill_rate_per_sec;
    return rl;
}

bool token_bucket_limiter_allow_request(TokenBucketLimiter* rl, const char* client_id, double timestamp_sec, double cost) {
    // TODO
    (void)rl; (void)client_id; (void)timestamp_sec; (void)cost;
    return false;
}

void token_bucket_limiter_free(TokenBucketLimiter* rl) {
    free(rl);
}`,
      cpp: `#include <string>
#include <unordered_map>
#include <algorithm>
using namespace std;

class TokenBucketLimiter {
    double capacity;
    double refillRatePerSec;
    struct Bucket { double tokens; double lastTs; };
    unordered_map<string, Bucket> buckets;
public:
    TokenBucketLimiter(double capacity, double refillRatePerSec)
        : capacity(capacity), refillRatePerSec(refillRatePerSec) {}

    bool allowRequest(const string& clientId, double timestampSec, double cost = 1.0) {
        // TODO: Compute refilled tokens and allow or reject request
        return false;
    }
};`,
      java: `import java.util.*;

class TokenBucketLimiter {
    private final double capacity;
    private final double refillRatePerSec;

    public TokenBucketLimiter(double capacity, double refillRatePerSec) {
        this.capacity = capacity;
        this.refillRatePerSec = refillRatePerSec;
    }

    public boolean allowRequest(String clientId, double timestampSec) {
        return allowRequest(clientId, timestampSec, 1.0);
    }

    public boolean allowRequest(String clientId, double timestampSec, double cost) {
        // TODO: Compute refilled tokens and allow or reject request
        return false;
    }
}`,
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
        self.refill_rate = refill_rate_per_sec
        self.buckets = {}

    def allow_request(self, client_id: str, timestamp_sec: float, cost: float = 1.0) -> bool:
        return False`,
      go: `package main

type bucketState struct {
    tokens float64
    lastTs float64
}

type TokenBucketLimiter struct {
    capacity         float64
    refillRatePerSec float64
    buckets          map[string]bucketState
}

func NewTokenBucketLimiter(capacity float64, refillRatePerSec float64) *TokenBucketLimiter {
    return &TokenBucketLimiter{
        capacity:         capacity,
        refillRatePerSec: refillRatePerSec,
        buckets:          make(map[string]bucketState),
    }
}

func (rl *TokenBucketLimiter) AllowRequest(clientId string, timestampSec float64, cost float64) bool {
    return false
}`,
      rust: `use std::collections::HashMap;

pub struct TokenBucketLimiter {
    capacity: f64,
    refill_rate_per_sec: f64,
    buckets: HashMap<String, (f64, f64)>,
}

impl TokenBucketLimiter {
    pub fn new(capacity: f64, refill_rate_per_sec: f64) -> Self {
        Self { capacity, refill_rate_per_sec, buckets: HashMap::new() }
    }

    pub fn allow_request(&mut self, _client_id: String, _timestamp_sec: f64, _cost: f64) -> bool {
        false
    }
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
        operations: [
          {
            op: "fn",
            fnName: "hasCircularDependency",
            args: [[["gateway", "auth"], ["auth", "users"], ["gateway", "orders"]]],
          },
        ],
        expected: false,
      },
      {
        id: "dep-2",
        name: "Case 2: Indirect 3-Node Cycle",
        expression:
          "return hasCircularDependency([['a', 'b'], ['b', 'c'], ['c', 'a']]);",
        operations: [
          {
            op: "fn",
            fnName: "hasCircularDependency",
            args: [[["a", "b"], ["b", "c"], ["c", "a"]]],
          },
        ],
        expected: true,
      },
      {
        id: "dep-3",
        name: "Case 3: Self-Loop & Disconnected",
        expression:
          "return hasCircularDependency([['x', 'y'], ['z', 'z']]);",
        operations: [
          {
            op: "fn",
            fnName: "hasCircularDependency",
            args: [[["x", "y"], ["z", "z"]]],
          },
        ],
        expected: true,
      },
    ],
    starterCode: {
      c: `#include <stdbool.h>
#include <stddef.h>

bool has_circular_dependency(const char* from[], const char* to[], int edge_count) {
    // TODO: Detect cycles via DFS 3-color states
    (void)from; (void)to; (void)edge_count;
    return false;
}`,
      cpp: `#include <string>
#include <vector>
using namespace std;

bool hasCircularDependency(const vector<vector<string>>& edges) {
    // TODO: Detect cycles via DFS 3-color states or Kahn's topological sort
    return false;
}`,
      java: `import java.util.*;

class Solution {
    public boolean hasCircularDependency(String[][] edges) {
        // TODO: Detect cycles via DFS 3-color states or Kahn's topological sort
        return false;
    }
}`,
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
      rust: `pub fn has_circular_dependency(edges: Vec<Vec<String>>) -> bool {
    // TODO: Detect cycles via DFS 3-color states or Kahn's topological sort
    let _ = edges;
    false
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
  {
    slug: "debug-broken-webhook-api",
    title: "Debug Broken Payment Webhook API",
    kind: "workplace",
    difficulty: "Medium",
    prompt:
      "Customers are seeing duplicate order confirmations because the webhook handler times out after 5 seconds and returns HTTP 500 under traffic bursts, triggering upstream retries without idempotency.",
    constraints: {
      domain: "Backend",
      skillSlug: "backend-api-engineering",
      skillName: "API Debugging & Idempotency",
      stakeholder: "VP of Engineering",
      contextBullets: [
        "Webhook handler synchronously writes orders, sends emails, and calls an external ERP API before responding.",
        "Duplicate webhook deliveries create duplicate database rows.",
        "Upstream provider retries up to 8 times whenever response > 5s or >= 500.",
      ],
      rubricCriteria: [
        {
          name: "Root Cause & Fast Fix",
          weight: 40,
          guidance: "Acknowledge quickly (202/200) and decouple heavy work to a queue with signature verification.",
        },
        {
          name: "Idempotency & Data Safety",
          weight: 35,
          guidance: "Enforce unique event/idempotency keys in PostgreSQL transactions to prevent double processing.",
        },
        {
          name: "Verification & Alerting",
          weight: 25,
          guidance: "Replay failed events safely and monitor webhook lag and dead-letter queues.",
        },
      ],
      estimatedMinutes: 20,
    },
    testCases: [],
    starterCode: { architectureChoice: "", tradeoffs: "", executionPlan: "" },
  },
  {
    slug: "review-checkout-pull-request",
    title: "Review High-Risk Checkout Pull Request",
    kind: "workplace",
    difficulty: "Medium",
    prompt:
      "A teammate opened a PR changing checkout discount calculation, inventory locking, and error logging. Identify correctness bugs, concurrency race conditions, security risks, and test gaps.",
    constraints: {
      domain: "Architecture",
      skillSlug: "code-review-architecture",
      skillName: "Code Review & Quality",
      stakeholder: "Principal Engineer",
      contextBullets: [
        "Code reads stock count, checks `stock > 0`, awaits payment API, then decrements stock without row locking.",
        "Raw request headers and user email appear in error logs.",
        "Coupon code check compares floating-point percentages before rounding.",
      ],
      rubricCriteria: [
        {
          name: "Concurrency & Correctness Findings",
          weight: 45,
          guidance: "Catch TOCTOU inventory race conditions, floating-point money bugs, and missing atomic transactions.",
        },
        {
          name: "Security & Privacy Review",
          weight: 30,
          guidance: "Flag PII/header leakage in logs and missing authorization/price-tampering guards.",
        },
        {
          name: "Constructive Test Recommendations",
          weight: 25,
          guidance: "Propose clear integration tests for parallel checkouts and boundary rounding cases.",
        },
      ],
      estimatedMinutes: 18,
    },
    testCases: [],
    starterCode: { architectureChoice: "", tradeoffs: "", executionPlan: "" },
  },
  {
    slug: "fix-stale-react-dashboard-state",
    title: "Fix Stale State & Slow Filters in Dashboard UI",
    kind: "workplace",
    difficulty: "Medium",
    prompt:
      "Users report that switching filters quickly on the analytics dashboard shows data from an earlier selection, and typing in the search bar causes noticeable lag across 2,000 rows.",
    constraints: {
      domain: "Frontend",
      skillSlug: "frontend-architecture",
      skillName: "React State & Performance",
      stakeholder: "Frontend Lead",
      contextBullets: [
        "Filter changes fire async fetches without AbortController or request versioning.",
        "Table rows re-render on every keystroke inside the parent state tree.",
        "URL query params fall out of sync with active filters on refresh.",
      ],
      rubricCriteria: [
        {
          name: "Race-Condition Prevention",
          weight: 40,
          guidance: "Cancel stale requests with AbortController or sequence tokens so late responses cannot overwrite newer filters.",
        },
        {
          name: "Rendering Performance",
          weight: 35,
          guidance: "Isolate input state, debounce queries, memoize expensive derived views or virtualize rows.",
        },
        {
          name: "UX & Regression Testing",
          weight: 25,
          guidance: "Sync URL state cleanly and verify rapid filter switching in automated UI tests.",
        },
      ],
      estimatedMinutes: 20,
    },
    testCases: [],
    starterCode: { architectureChoice: "", tradeoffs: "", executionPlan: "" },
  },
  {
    slug: "write-incident-api-runbook",
    title: "Write Production Rate-Limit & Failover Runbook",
    kind: "workplace",
    difficulty: "Easy",
    prompt:
      "Write clear technical documentation and an on-call runbook explaining how engineers should diagnose Redis rate-limit outages, verify PostgreSQL fallback behavior, and recover safely.",
    constraints: {
      domain: "Cloud & DevOps",
      skillSlug: "technical-documentation",
      skillName: "Technical Documentation & Operations",
      stakeholder: "Site Reliability Lead",
      contextBullets: [
        "Target audience includes newly hired engineers joining on-call rotation.",
        "Must cover symptoms, safe verification commands, mitigation steps, and escalation thresholds.",
        "Should avoid ambiguous jargon and keep steps copy-pasteable under stress.",
      ],
      rubricCriteria: [
        {
          name: "Clarity & Actionability",
          weight: 40,
          guidance: "Provide crisp triage symptoms, step-by-step commands, and unambiguous decision points.",
        },
        {
          name: "Risk & Trade-off Guidance",
          weight: 35,
          guidance: "Explain fail-closed vs fallback trade-offs and capacity impacts on PostgreSQL.",
        },
        {
          name: "Recovery Verification & Handoff",
          weight: 25,
          guidance: "Define metrics confirming full recovery and post-incident follow-up steps.",
        },
      ],
      estimatedMinutes: 15,
    },
    testCases: [],
    starterCode: { architectureChoice: "", tradeoffs: "", executionPlan: "" },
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
