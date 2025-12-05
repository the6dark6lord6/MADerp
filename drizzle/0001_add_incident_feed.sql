CREATE TABLE IF NOT EXISTS "incident_feed_entry" (
  "id" text PRIMARY KEY NOT NULL,
  "incident_id" text NOT NULL,
  "author_id" text,
  "author_role" text DEFAULT 'system' NOT NULL,
  "entry_type" text NOT NULL,
  "content_text" text,
  "content_json" text,
  "attachments" text,
  "visibility" text DEFAULT '["tech","dispatcher","admin"]' NOT NULL,
  "createdAt" integer DEFAULT (unixepoch()) NOT NULL,
  "updatedAt" integer DEFAULT (unixepoch()) NOT NULL,
  FOREIGN KEY ("incident_id") REFERENCES "incident" ("id") ON DELETE cascade ON UPDATE no action,
  FOREIGN KEY ("author_id") REFERENCES "user" ("id") ON DELETE set null ON UPDATE no action
);

CREATE INDEX IF NOT EXISTS "feed_incident_idx" ON "incident_feed_entry" ("incident_id");
CREATE INDEX IF NOT EXISTS "feed_incident_created_idx" ON "incident_feed_entry" ("incident_id", "createdAt");
