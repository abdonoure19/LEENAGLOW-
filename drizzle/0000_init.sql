CREATE TYPE "public"."category" AS ENUM('skincare', 'maquillage', 'cheveux', 'hygiene', 'autre');--> statement-breakpoint
CREATE TYPE "public"."content_type" AS ENUM('instagram_reel', 'instagram_story', 'instagram_highlight', 'tiktok_video', 'ugc_photo', 'unboxing', 'other');--> statement-breakpoint
CREATE TYPE "public"."platform" AS ENUM('instagram', 'tiktok', 'other');--> statement-breakpoint
CREATE TABLE "brands" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"logo_url" text,
	"description" text,
	"category" text,
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "brands_slug_unique" UNIQUE("slug"),
	CONSTRAINT "brands_slug_format" CHECK ("brands"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "brands_name_not_blank" CHECK (length(trim("brands"."name")) > 0)
);
--> statement-breakpoint
CREATE TABLE "portfolio_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"brand_id" uuid,
	"title" text NOT NULL,
	"description" text,
	"content_type" "content_type" NOT NULL,
	"platform" "platform" NOT NULL,
	"external_url" text,
	"thumbnail_url" text,
	"category" "category" NOT NULL,
	"publication_date" date,
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"show_in_general_portfolio" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "portfolio_items_title_not_blank" CHECK (length(trim("portfolio_items"."title")) > 0),
	CONSTRAINT "portfolio_items_external_url_https" CHECK ("portfolio_items"."external_url" IS NULL OR "portfolio_items"."external_url" ~ '^https://')
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"contact_email" text NOT NULL,
	"contact_phone" text NOT NULL,
	"whatsapp_number" text NOT NULL,
	"instagram_url" text NOT NULL,
	"instagram_handle" text NOT NULL,
	"tiktok_url" text NOT NULL,
	"tiktok_handle" text NOT NULL,
	"hero_tagline" text,
	"availability_label" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_singleton" CHECK ("settings"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "statistics" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"instagram_followers" integer NOT NULL,
	"instagram_following" integer,
	"tiktok_followers" integer NOT NULL,
	"tiktok_likes" integer NOT NULL,
	"most_viewed_video" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "statistics_singleton" CHECK ("statistics"."id" = 1),
	CONSTRAINT "statistics_non_negative" CHECK ("statistics"."instagram_followers" >= 0 AND ("statistics"."instagram_following" IS NULL OR "statistics"."instagram_following" >= 0)
          AND "statistics"."tiktok_followers" >= 0 AND "statistics"."tiktok_likes" >= 0 AND "statistics"."most_viewed_video" >= 0)
);
--> statement-breakpoint
CREATE TABLE "statistics_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"instagram_followers" integer NOT NULL,
	"instagram_following" integer,
	"tiktok_followers" integer NOT NULL,
	"tiktok_likes" integer NOT NULL,
	"most_viewed_video" integer NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "portfolio_items" ADD CONSTRAINT "portfolio_items_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "brands_active_order_idx" ON "brands" USING btree ("is_active","display_order");--> statement-breakpoint
CREATE INDEX "portfolio_items_brand_idx" ON "portfolio_items" USING btree ("brand_id","is_published","display_order");--> statement-breakpoint
CREATE INDEX "portfolio_items_general_idx" ON "portfolio_items" USING btree ("is_published","show_in_general_portfolio","display_order");--> statement-breakpoint
CREATE INDEX "statistics_history_recorded_at_idx" ON "statistics_history" USING btree ("recorded_at");