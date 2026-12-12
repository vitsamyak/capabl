-- AlterTable
ALTER TABLE "DigitalTwin" ADD COLUMN     "aiModel" TEXT,
ADD COLUMN     "aiProvider" TEXT,
ADD COLUMN     "aiStatus" TEXT,
ADD COLUMN     "scoreBreakdown" JSONB,
ALTER COLUMN "lastSyncedAt" DROP NOT NULL;

-- AlterTable
ALTER TABLE "EvidenceArtifact" ADD COLUMN     "aiModel" TEXT,
ADD COLUMN     "aiProvider" TEXT,
ADD COLUMN     "aiStatus" TEXT;

-- AlterTable
ALTER TABLE "TwinSkill" ADD COLUMN     "aiModel" TEXT,
ADD COLUMN     "aiProvider" TEXT,
ADD COLUMN     "rationale" TEXT,
ADD COLUMN     "sourceKind" TEXT;
