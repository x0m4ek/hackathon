CREATE TABLE "email_automations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"trigger" text NOT NULL,
	"offset_minutes" integer DEFAULT 0 NOT NULL,
	"audiences" text[] NOT NULL,
	"subject" jsonb NOT NULL,
	"body" jsonb NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "email_log" ADD COLUMN "automation_id" uuid;--> statement-breakpoint
ALTER TABLE "email_automations" ADD CONSTRAINT "email_automations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "email_automations_event" ON "email_automations" USING btree ("event_id");--> statement-breakpoint
ALTER TABLE "email_log" ADD CONSTRAINT "email_log_automation_id_email_automations_id_fk" FOREIGN KEY ("automation_id") REFERENCES "public"."email_automations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "email_log_automation_once" ON "email_log" USING btree ("automation_id","user_id") WHERE "email_log"."automation_id" is not null;