-- CreateTable
CREATE TABLE "ProblemSource" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "licenseName" TEXT NOT NULL,
    "licenseUrl" TEXT,
    "redistributionAllowed" BOOLEAN NOT NULL DEFAULT false,
    "attributionText" TEXT NOT NULL,
    "termsCheckedAt" TIMESTAMP(3),
    "baseUrl" TEXT,
    "isMetadataOnly" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProblemSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Problem" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "constraintsText" TEXT,
    "inputFormat" TEXT,
    "outputFormat" TEXT,
    "examples" JSONB,
    "sampleTestCases" JSONB,
    "hiddenTestCases" JSONB,
    "harnessType" TEXT NOT NULL DEFAULT 'stdio',
    "starterCode" JSONB,
    "supportedLanguages" TEXT[] DEFAULT ARRAY['typescript', 'javascript', 'python', 'go']::TEXT[],
    "sourcePlatform" TEXT NOT NULL,
    "originalUrl" TEXT NOT NULL,
    "externalRating" INTEGER,
    "acceptanceRate" DOUBLE PRECISION,
    "solvedCountExternal" INTEGER,
    "timeComplexity" TEXT,
    "spaceComplexity" TEXT,
    "estimatedMinutes" INTEGER,
    "isRunnable" BOOLEAN NOT NULL DEFAULT false,
    "metadataOnly" BOOLEAN NOT NULL DEFAULT true,
    "licenseVerified" BOOLEAN NOT NULL DEFAULT false,
    "contentHash" TEXT NOT NULL,
    "dailyFeaturedDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Problem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProblemTopic" (
    "id" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "topicSlug" TEXT NOT NULL,
    "topicName" TEXT NOT NULL,

    CONSTRAINT "ProblemTopic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserProblemProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'unsolved',
    "attemptsCount" INTEGER NOT NULL DEFAULT 0,
    "bestPassRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "bestScore" INTEGER,
    "lastLanguage" TEXT,
    "lastCode" TEXT,
    "bestTimeTakenSec" INTEGER,
    "firstSolvedAt" TIMESTAMP(3),
    "lastAttemptAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProblemProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProblemSubmission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "passedCount" INTEGER NOT NULL DEFAULT 0,
    "totalCount" INTEGER NOT NULL DEFAULT 0,
    "passRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "durationMs" INTEGER,
    "timeTakenSec" INTEGER,
    "codeQualityScore" INTEGER,
    "timeComplexity" TEXT,
    "spaceComplexity" TEXT,
    "aiFeedback" TEXT,
    "aiReviewStatus" TEXT,
    "aiProvider" TEXT,
    "aiModel" TEXT,
    "sandboxMode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProblemSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProblemRecommendation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "priorityScore" DOUBLE PRECISION NOT NULL,
    "whyRecommended" TEXT NOT NULL,
    "targetSkill" TEXT NOT NULL,
    "currentProficiency" INTEGER NOT NULL,
    "expectedDifficulty" TEXT NOT NULL,
    "learningObjective" TEXT NOT NULL,
    "evidenceSignals" JSONB NOT NULL,
    "aiStatus" TEXT NOT NULL DEFAULT 'deterministic',
    "aiProvider" TEXT,
    "aiModel" TEXT,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProblemRecommendation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProblemSyncJob" (
    "id" TEXT NOT NULL,
    "sourceKey" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "cursorOffset" INTEGER NOT NULL DEFAULT 0,
    "fetchedCount" INTEGER NOT NULL DEFAULT 0,
    "insertedCount" INTEGER NOT NULL DEFAULT 0,
    "updatedCount" INTEGER NOT NULL DEFAULT 0,
    "skippedDuplicates" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProblemSyncJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProblemSource_key_key" ON "ProblemSource"("key");

-- CreateIndex
CREATE INDEX "ProblemSource_redistributionAllowed_isMetadataOnly_idx" ON "ProblemSource"("redistributionAllowed", "isMetadataOnly");

-- CreateIndex
CREATE UNIQUE INDEX "Problem_slug_key" ON "Problem"("slug");

-- CreateIndex
CREATE INDEX "Problem_difficulty_isRunnable_metadataOnly_licenseVerified_idx" ON "Problem"("difficulty", "isRunnable", "metadataOnly", "licenseVerified");

-- CreateIndex
CREATE INDEX "Problem_isRunnable_metadataOnly_createdAt_idx" ON "Problem"("isRunnable", "metadataOnly", "createdAt");

-- CreateIndex
CREATE INDEX "Problem_sourcePlatform_difficulty_idx" ON "Problem"("sourcePlatform", "difficulty");

-- CreateIndex
CREATE INDEX "Problem_dailyFeaturedDate_idx" ON "Problem"("dailyFeaturedDate");

-- CreateIndex
CREATE UNIQUE INDEX "Problem_sourceId_externalId_key" ON "Problem"("sourceId", "externalId");

-- CreateIndex
CREATE INDEX "ProblemTopic_topicSlug_idx" ON "ProblemTopic"("topicSlug");

-- CreateIndex
CREATE INDEX "ProblemTopic_topicName_idx" ON "ProblemTopic"("topicName");

-- CreateIndex
CREATE UNIQUE INDEX "ProblemTopic_problemId_topicSlug_key" ON "ProblemTopic"("problemId", "topicSlug");

-- CreateIndex
CREATE INDEX "UserProblemProgress_userId_status_idx" ON "UserProblemProgress"("userId", "status");

-- CreateIndex
CREATE INDEX "UserProblemProgress_userId_firstSolvedAt_idx" ON "UserProblemProgress"("userId", "firstSolvedAt");

-- CreateIndex
CREATE INDEX "UserProblemProgress_userId_lastAttemptAt_idx" ON "UserProblemProgress"("userId", "lastAttemptAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserProblemProgress_userId_problemId_key" ON "UserProblemProgress"("userId", "problemId");

-- CreateIndex
CREATE INDEX "ProblemSubmission_userId_problemId_createdAt_idx" ON "ProblemSubmission"("userId", "problemId", "createdAt");

-- CreateIndex
CREATE INDEX "ProblemSubmission_userId_status_createdAt_idx" ON "ProblemSubmission"("userId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "ProblemRecommendation_userId_rank_idx" ON "ProblemRecommendation"("userId", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "ProblemRecommendation_userId_problemId_key" ON "ProblemRecommendation"("userId", "problemId");

-- CreateIndex
CREATE INDEX "ProblemSyncJob_sourceKey_status_idx" ON "ProblemSyncJob"("sourceKey", "status");

-- CreateIndex
CREATE INDEX "ProblemSyncJob_createdAt_idx" ON "ProblemSyncJob"("createdAt");

-- AddForeignKey
ALTER TABLE "Problem" ADD CONSTRAINT "Problem_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "ProblemSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProblemTopic" ADD CONSTRAINT "ProblemTopic_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserProblemProgress" ADD CONSTRAINT "UserProblemProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserProblemProgress" ADD CONSTRAINT "UserProblemProgress_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProblemSubmission" ADD CONSTRAINT "ProblemSubmission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProblemSubmission" ADD CONSTRAINT "ProblemSubmission_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProblemRecommendation" ADD CONSTRAINT "ProblemRecommendation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProblemRecommendation" ADD CONSTRAINT "ProblemRecommendation_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
