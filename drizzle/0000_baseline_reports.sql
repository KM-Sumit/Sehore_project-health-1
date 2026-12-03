-- Baseline reports table for fresh databases. Existing databases skip CREATE
-- and apply 0001 column extensions instead.

CREATE TABLE IF NOT EXISTS "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid REFERENCES "users"("id") ON DELETE CASCADE,
	"booking_id" uuid,
	"test_id" uuid,
	"report_title" text,
	"test_name" text,
	"report_date" date,
	"remarks" text,
	"file_url" text NOT NULL,
	"storage_key" text,
	"storage_provider" text DEFAULT 'local',
	"original_file_name" text,
	"file_size" integer,
	"file_hash" text,
	"result_summary" text,
	"uploaded_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
