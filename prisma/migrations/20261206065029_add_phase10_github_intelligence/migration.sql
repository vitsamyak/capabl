-- AlterTable
ALTER TABLE "User" ADD COLUMN     "githubPrivateCodeConsent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "githubPrivateConsentAt" TIMESTAMP(3),
ADD COLUMN     "githubSyncEtag" TEXT;
