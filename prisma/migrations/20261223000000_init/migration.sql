-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "InvestigationStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'PARTIAL', 'FAILED');

-- CreateEnum
CREATE TYPE "ClaimKind" AS ENUM ('SCRIPT', 'ENV_VAR', 'FILE_PATH', 'API_ROUTE', 'VERSION', 'BEHAVIOR');

-- CreateEnum
CREATE TYPE "ClaimOutcome" AS ENUM ('PENDING', 'CONSISTENT', 'CONTRADICTED', 'INCONCLUSIVE', 'NOT_REVIEWED');

-- CreateEnum
CREATE TYPE "Verdict" AS ENUM ('VERIFIED', 'LIKELY', 'INCONCLUSIVE');

-- CreateEnum
CREATE TYPE "Severity" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "EvidenceKind" AS ENUM ('EXCERPT', 'ABSENCE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "clerkUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Repository" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "githubId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "defaultBranch" TEXT NOT NULL,
    "isPrivate" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Repository_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Investigation" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "commitSha" TEXT NOT NULL,
    "status" "InvestigationStatus" NOT NULL DEFAULT 'QUEUED',
    "engineVersion" TEXT NOT NULL,
    "failureReason" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Investigation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Claim" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "kind" "ClaimKind" NOT NULL,
    "outcome" "ClaimOutcome" NOT NULL DEFAULT 'PENDING',
    "text" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "startLine" INTEGER NOT NULL,
    "endLine" INTEGER NOT NULL,

    CONSTRAINT "Claim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Finding" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "claimId" TEXT NOT NULL,
    "verdict" "Verdict" NOT NULL,
    "severity" "Severity" NOT NULL,
    "title" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "dismissedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Finding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evidence" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "findingId" TEXT NOT NULL,
    "kind" "EvidenceKind" NOT NULL,
    "path" TEXT,
    "startLine" INTEGER,
    "endLine" INTEGER,
    "excerpt" TEXT,
    "contentHash" TEXT,
    "searchedFor" TEXT,
    "filesSearched" INTEGER,
    "filesSkipped" INTEGER,

    CONSTRAINT "Evidence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_clerkUserId_key" ON "User"("clerkUserId");

-- CreateIndex
CREATE UNIQUE INDEX "Repository_id_ownerId_key" ON "Repository"("id", "ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Repository_ownerId_githubId_key" ON "Repository"("ownerId", "githubId");

-- CreateIndex
CREATE INDEX "Investigation_ownerId_createdAt_idx" ON "Investigation"("ownerId", "createdAt");

-- CreateIndex
CREATE INDEX "Investigation_repositoryId_ownerId_idx" ON "Investigation"("repositoryId", "ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Investigation_id_ownerId_key" ON "Investigation"("id", "ownerId");

-- CreateIndex
CREATE INDEX "Claim_investigationId_ownerId_idx" ON "Claim"("investigationId", "ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Claim_id_ownerId_key" ON "Claim"("id", "ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Finding_id_ownerId_key" ON "Finding"("id", "ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Finding_claimId_ownerId_key" ON "Finding"("claimId", "ownerId");

-- CreateIndex
CREATE INDEX "Evidence_findingId_ownerId_idx" ON "Evidence"("findingId", "ownerId");

-- AddForeignKey
ALTER TABLE "Repository" ADD CONSTRAINT "Repository_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Investigation" ADD CONSTRAINT "Investigation_repositoryId_ownerId_fkey" FOREIGN KEY ("repositoryId", "ownerId") REFERENCES "Repository"("id", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Claim" ADD CONSTRAINT "Claim_investigationId_ownerId_fkey" FOREIGN KEY ("investigationId", "ownerId") REFERENCES "Investigation"("id", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Finding" ADD CONSTRAINT "Finding_claimId_ownerId_fkey" FOREIGN KEY ("claimId", "ownerId") REFERENCES "Claim"("id", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evidence" ADD CONSTRAINT "Evidence_findingId_ownerId_fkey" FOREIGN KEY ("findingId", "ownerId") REFERENCES "Finding"("id", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;

