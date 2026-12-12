-- AlterTable
ALTER TABLE "AssessmentChallenge" ADD COLUMN     "ownerUserId" TEXT;

-- AlterTable
ALTER TABLE "Submission" ADD COLUMN     "provider" TEXT,
ADD COLUMN     "rubricBreakdown" JSONB;

-- CreateIndex
CREATE INDEX "AssessmentChallenge_kind_ownerUserId_idx" ON "AssessmentChallenge"("kind", "ownerUserId");

-- AddForeignKey
ALTER TABLE "AssessmentChallenge" ADD CONSTRAINT "AssessmentChallenge_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
