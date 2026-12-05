-- AlterTable
ALTER TABLE "User" ADD COLUMN     "demoLastActiveAt" TIMESTAMP(3),
ADD COLUMN     "demoWorkspaceHash" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_demoWorkspaceHash_key" ON "User"("demoWorkspaceHash");
