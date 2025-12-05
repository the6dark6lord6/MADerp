ALTER TABLE "intervention_type"
  ADD COLUMN "assessment_minutes" integer NOT NULL DEFAULT 15;

ALTER TABLE "intervention_type"
  ADD COLUMN "assessment_tolerance_minutes" integer NOT NULL DEFAULT 5;
