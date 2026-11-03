-- Null Pointer Initial Schema Migration with Search Extensions & Triggers

-- 1. Enable pg_trgm extension for fuzzy trigram text search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 2. Create Enums
DO $$ BEGIN
    CREATE TYPE "Role" AS ENUM ('USER', 'MODERATOR', 'ADMIN');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "OtpPurpose" AS ENUM ('VERIFY', 'RESET');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "Platform" AS ENUM ('LEETCODE', 'CODEFORCES');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "SyncStatus" AS ENUM ('SUCCESS', 'FAILED', 'PENDING');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "TrackKind" AS ENUM ('DSA', 'CS');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "SubmissionStatus" AS ENUM ('QUEUED', 'RUNNING', 'ACCEPTED', 'WRONG_ANSWER', 'TLE', 'MLE', 'RUNTIME_ERROR', 'COMPILE_ERROR', 'INTERNAL_ERROR');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ProblemProgressStatus" AS ENUM ('UNATTEMPTED', 'ATTEMPTED', 'SOLVED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "RevisionStage" AS ENUM ('STAGE_1', 'STAGE_2', 'STAGE_3', 'STAGE_4', 'DONE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ActivityType" AS ENUM ('SOLVE', 'NOTE', 'REVISION', 'STUDY', 'UPLOAD');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ResourceStatus" AS ENUM ('ACTIVE', 'HIDDEN', 'REMOVED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'RESOLVED', 'DISMISSED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "VoteValue" AS ENUM ('UP', 'DOWN');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "NotificationType" AS ENUM ('REPORT_FILED', 'RESOURCE_HIDDEN', 'RESOURCE_RESTORED', 'ACCOUNT_BANNED', 'ACCOUNT_UNBANNED', 'SUBMISSION_JUDGED', 'REVISION_DUE', 'PLATFORM_SYNCED', 'WELCOME');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ReminderChannel" AS ENUM ('EMAIL', 'TELEGRAM');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ImportKind" AS ENUM ('CS_CONTENT', 'DSA_PROBLEMS', 'KNEST_MIGRATION');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ImportStatus" AS ENUM ('RUNNING', 'COMPLETED', 'FAILED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Resources search vector and triggers
ALTER TABLE "resources" ADD COLUMN IF NOT EXISTS "search_vector" tsvector;

CREATE OR REPLACE FUNCTION resources_search_trigger() RETURNS trigger AS $$
BEGIN
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.description, '')), 'B');
  return new;
END
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tsvectorupdate_resources ON "resources";
CREATE TRIGGER tsvectorupdate_resources BEFORE INSERT OR UPDATE
ON "resources" FOR EACH ROW EXECUTE FUNCTION resources_search_trigger();

-- 4. Create Trigram and Full-Text Search Indexes
CREATE INDEX IF NOT EXISTS idx_resources_search_vector ON "resources" USING GIN ("search_vector");
CREATE INDEX IF NOT EXISTS idx_resources_title_trgm ON "resources" USING GIN ("title" gin_trgm_ops);

