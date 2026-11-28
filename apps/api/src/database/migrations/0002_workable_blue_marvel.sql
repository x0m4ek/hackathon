CREATE TYPE "public"."zone_kind" AS ENUM('stage', 'room', 'food', 'registration', 'lounge', 'other');--> statement-breakpoint
CREATE TABLE "floors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"key" text NOT NULL,
	"name" jsonb NOT NULL,
	"level" integer DEFAULT 0 NOT NULL,
	"plan_url" text,
	"aspect" real DEFAULT 1.5 NOT NULL,
	CONSTRAINT "floors_eventId_key_unique" UNIQUE("event_id","key")
);
--> statement-breakpoint
CREATE TABLE "assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mime" text NOT NULL,
	"size" integer NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rooms" ADD COLUMN "zone" "zone_kind" DEFAULT 'room' NOT NULL;--> statement-breakpoint
ALTER TABLE "rooms" ADD COLUMN "floor_id" uuid;--> statement-breakpoint
ALTER TABLE "rooms" ADD COLUMN "area" jsonb;--> statement-breakpoint
ALTER TABLE "floors" ADD CONSTRAINT "floors_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_floor_id_floors_id_fk" FOREIGN KEY ("floor_id") REFERENCES "public"."floors"("id") ON DELETE set null ON UPDATE no action;