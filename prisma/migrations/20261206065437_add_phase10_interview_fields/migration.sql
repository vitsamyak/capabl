-- AlterTable
ALTER TABLE "InterviewSession" ADD COLUMN     "accuracyScore" INTEGER,
ADD COLUMN     "clarityScore" INTEGER,
ADD COLUMN     "model" TEXT,
ADD COLUMN     "provider" TEXT;

-- AlterTable
ALTER TABLE "InterviewTurn" ADD COLUMN     "focusArea" TEXT;
