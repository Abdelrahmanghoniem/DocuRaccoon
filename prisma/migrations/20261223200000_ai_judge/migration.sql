ALTER TABLE "Investigation" ADD COLUMN "aiModel" TEXT, ADD COLUMN "statementsFound" INTEGER;

CREATE TABLE "AiDailyUsage" (
    "day" DATE NOT NULL,
    "scope" TEXT NOT NULL,
    "requests" INTEGER NOT NULL,
    "tokens" INTEGER NOT NULL,

    CONSTRAINT "AiDailyUsage_pkey" PRIMARY KEY ("day", "scope")
);

CREATE TABLE "AiVerdictCache" (
    "ownerId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "judgment" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiVerdictCache_pkey" PRIMARY KEY ("ownerId", "key")
);

ALTER TABLE "AiVerdictCache" ADD CONSTRAINT "AiVerdictCache_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

GRANT SELECT, INSERT, UPDATE, DELETE ON "AiDailyUsage", "AiVerdictCache" TO docuraccoon_app;

ALTER TABLE "AiVerdictCache" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AiVerdictCache" FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_isolation ON "AiVerdictCache"
  USING ("ownerId" = current_setting('app.user_id', true))
  WITH CHECK ("ownerId" = current_setting('app.user_id', true));
