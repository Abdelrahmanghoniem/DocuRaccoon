-- Restricted app role and Row Level Security. Runs as the database owner.

-- NOLOGIN here; `npm run db:app-role` gives it a password. It owns nothing and cannot bypass RLS.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'docuraccoon_app') THEN
    CREATE ROLE docuraccoon_app NOLOGIN NOBYPASSRLS;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO docuraccoon_app;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON "User", "Repository", "Investigation", "Claim", "Finding", "Evidence" TO docuraccoon_app;

-- withOwner() sets app.user_id for one transaction. When it is unset no row matches, so forgetting it fails closed.
-- There is deliberately no bypass setting.
DO $$
DECLARE
  private_table text;
BEGIN
  FOREACH private_table IN ARRAY ARRAY['Repository', 'Investigation', 'Claim', 'Finding', 'Evidence'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', private_table);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', private_table);
    EXECUTE format(
      'CREATE POLICY owner_isolation ON %I USING ("ownerId" = current_setting(''app.user_id'', true)) '
      'WITH CHECK ("ownerId" = current_setting(''app.user_id'', true))',
      private_table
    );
  END LOOP;
END
$$;

-- Evidence must be traceable: an excerpt names its exact lines, an absence says what was searched.
ALTER TABLE "Evidence" ADD CONSTRAINT "Evidence_is_traceable" CHECK (
  CASE "kind"
    WHEN 'EXCERPT' THEN num_nulls("path", "startLine", "endLine", "excerpt", "contentHash") = 0
      AND "startLine" >= 1 AND "endLine" >= "startLine"
    WHEN 'ABSENCE' THEN num_nulls("searchedFor", "filesSearched", "filesSkipped") = 0
  END
);
ALTER TABLE "Claim" ADD CONSTRAINT "Claim_lines" CHECK ("startLine" >= 1 AND "endLine" >= "startLine");
