-- AlterTable
ALTER TABLE "Submission" ADD COLUMN     "aiModel" TEXT,
ADD COLUMN     "aiProvider" TEXT,
ADD COLUMN     "aiReviewStatus" TEXT;

-- CreateTable
CREATE TABLE "ExternalProblemCatalog" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'codeforces',
    "externalId" TEXT NOT NULL,
    "contestId" INTEGER NOT NULL,
    "problemIndex" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "rating" INTEGER,
    "difficulty" TEXT NOT NULL,
    "tags" TEXT[],
    "url" TEXT NOT NULL,
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExternalProblemCatalog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ExternalProblemCatalog_externalId_key" ON "ExternalProblemCatalog"("externalId");

-- CreateIndex
CREATE INDEX "ExternalProblemCatalog_source_difficulty_idx" ON "ExternalProblemCatalog"("source", "difficulty");

-- CreateIndex
CREATE INDEX "ExternalProblemCatalog_syncedAt_idx" ON "ExternalProblemCatalog"("syncedAt");
