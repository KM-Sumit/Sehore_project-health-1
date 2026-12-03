-- Extend existing reports table to support Admin-uploaded patient PDF reports
-- while remaining compatible with booking-linked reports.

ALTER TABLE "reports" ALTER COLUMN "booking_id" DROP NOT NULL;
ALTER TABLE "reports" ALTER COLUMN "test_id" DROP NOT NULL;

ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "user_id" uuid REFERENCES "users"("id") ON DELETE CASCADE;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "report_title" text;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "test_name" text;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "report_date" date;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "remarks" text;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "storage_key" text;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "storage_provider" text DEFAULT 'local';
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "original_file_name" text;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "file_size" integer;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "file_hash" text;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "uploaded_by" uuid REFERENCES "users"("id") ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS "idx_reports_user_id" ON "reports" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_reports_report_date" ON "reports" ("report_date");
CREATE INDEX IF NOT EXISTS "idx_reports_user_file_hash" ON "reports" ("user_id", "file_hash");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_reports_user_file_hash_unique"
	ON "reports" ("user_id", "file_hash")
	WHERE "user_id" IS NOT NULL AND "file_hash" IS NOT NULL;
