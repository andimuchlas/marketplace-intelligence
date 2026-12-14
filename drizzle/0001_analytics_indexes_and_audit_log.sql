-- Idempotent: production may already have "promotions" (created earlier via `drizzle-kit push`).
CREATE TABLE IF NOT EXISTS "admin_audit_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"action" varchar(20) NOT NULL,
	"promotion_id" integer,
	"details" jsonb,
	"client_ip_hash" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "promotions" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"subtitle" text,
	"badge" text DEFAULT 'Diskon Kilat' NOT NULL,
	"marketplace" varchar(50) NOT NULL,
	"type" varchar(30) DEFAULT 'product_spotlight' NOT NULL,
	"image_url" text NOT NULL,
	"original_price" integer,
	"deal_price" integer,
	"discount_percent" integer,
	"target_url" text NOT NULL,
	"cta_text" text DEFAULT 'Cek Promo' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"start_date" timestamp,
	"end_date" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "admin_audit_log_created_idx" ON "admin_audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "promotions_active_sort_idx" ON "promotions" USING btree ("is_active","sort_order");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "affiliate_clicks_created_idx" ON "affiliate_clicks" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "affiliate_clicks_marketplace_created_idx" ON "affiliate_clicks" USING btree ("marketplace","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "price_snapshots_query_created_idx" ON "price_snapshots" USING btree ("query","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "price_snapshots_created_idx" ON "price_snapshots" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "trending_searches_count_idx" ON "trending_searches" USING btree ("search_count");