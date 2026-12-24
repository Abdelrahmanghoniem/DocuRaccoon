-- The user's own verdict on a claim. It replaces dismissing: "the docs are right" about a contradiction is a false alarm.
CREATE TYPE "Answer" AS ENUM ('DOCS_RIGHT', 'DOCS_WRONG');
ALTER TABLE "Claim" ADD COLUMN "answer" "Answer", ADD COLUMN "answeredAt" TIMESTAMPTZ(3);

-- Keep what was dismissed. The policies are lifted for the tables' owner only, and only inside this transaction.
ALTER TABLE "Claim" NO FORCE ROW LEVEL SECURITY;
ALTER TABLE "Finding" NO FORCE ROW LEVEL SECURITY;
UPDATE "Claim" SET "answer" = 'DOCS_RIGHT', "answeredAt" = "Finding"."dismissedAt"
  FROM "Finding" WHERE "Finding"."claimId" = "Claim"."id" AND "Finding"."dismissedAt" IS NOT NULL;
ALTER TABLE "Claim" FORCE ROW LEVEL SECURITY;
ALTER TABLE "Finding" FORCE ROW LEVEL SECURITY;

ALTER TABLE "Finding" DROP COLUMN "dismissedAt";
CREATE INDEX "Claim_ownerId_answeredAt_idx" ON "Claim"("ownerId", "answeredAt");
