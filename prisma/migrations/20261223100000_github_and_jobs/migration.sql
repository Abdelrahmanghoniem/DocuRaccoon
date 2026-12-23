-- AlterTable
ALTER TABLE "Investigation" ADD COLUMN     "docsRead" INTEGER,
ADD COLUMN     "filesRead" INTEGER,
ADD COLUMN     "filesSkipped" INTEGER;

-- CreateTable
CREATE TABLE "GitHubConnection" (
    "ownerId" TEXT NOT NULL,
    "login" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "accessTokenExpiresAt" TIMESTAMPTZ(3),
    "refreshToken" TEXT,
    "refreshLeaseUntil" TIMESTAMPTZ(3),
    "connectedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GitHubConnection_pkey" PRIMARY KEY ("ownerId")
);

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "leaseToken" TEXT,
    "availableAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Job_availableAt_idx" ON "Job"("availableAt");

-- CreateIndex
CREATE UNIQUE INDEX "Job_investigationId_ownerId_key" ON "Job"("investigationId", "ownerId");

-- AddForeignKey
ALTER TABLE "GitHubConnection" ADD CONSTRAINT "GitHubConnection_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_investigationId_ownerId_fkey" FOREIGN KEY ("investigationId", "ownerId") REFERENCES "Investigation"("id", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;


-- One active investigation per repository. A double click finds the open case instead of starting a second one.
CREATE UNIQUE INDEX "Investigation_one_active" ON "Investigation" ("ownerId", "repositoryId") WHERE "status" IN ('QUEUED', 'RUNNING');

GRANT SELECT, INSERT, UPDATE, DELETE ON "GitHubConnection", "Job" TO docuraccoon_app;

ALTER TABLE "GitHubConnection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GitHubConnection" FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_isolation ON "GitHubConnection"
  USING ("ownerId" = current_setting('app.user_id', true))
  WITH CHECK ("ownerId" = current_setting('app.user_id', true));
