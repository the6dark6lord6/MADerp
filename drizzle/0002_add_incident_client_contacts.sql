ALTER TABLE "incident"
  ADD COLUMN "client_phone" text NOT NULL DEFAULT '';

ALTER TABLE "incident"
  ADD COLUMN "client_email" text NOT NULL DEFAULT '';
