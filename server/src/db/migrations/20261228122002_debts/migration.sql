CREATE TYPE "debt_direction" AS ENUM('PAYABLE', 'RECEIVABLE');--> statement-breakpoint
CREATE SEQUENCE "public"."debt_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "public"."debt_payment_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "debt_payment" (
	"id" varchar(20) PRIMARY KEY DEFAULT prefixed_id('DPAY', nextval('debt_payment_id_seq')),
	"debt_id" varchar(20) NOT NULL,
	"transaction_id" varchar(20),
	"amount" bigint NOT NULL,
	"paid_at" timestamp with time zone DEFAULT now() NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "debt_payment_id_format" CHECK ("id" ~ '^DPAY[0-9]{3,}$'),
	CONSTRAINT "debt_payment_amount_range" CHECK ("amount" > 0 AND "amount" <= 999999999999)
);
--> statement-breakpoint
CREATE TABLE "debt" (
	"id" varchar(20) PRIMARY KEY DEFAULT prefixed_id('DEBT', nextval('debt_id_seq')),
	"user_id" varchar(20) NOT NULL,
	"transaction_id" varchar(20),
	"direction" "debt_direction" NOT NULL,
	"counterparty" varchar(100) NOT NULL,
	"amount" bigint NOT NULL,
	"incurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"due_date" date,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "debt_id_format" CHECK ("id" ~ '^DEBT[0-9]{3,}$'),
	CONSTRAINT "debt_amount_range" CHECK ("amount" > 0 AND "amount" <= 999999999999)
);
--> statement-breakpoint
CREATE INDEX "debt_payment_debt_paid_idx" ON "debt_payment" ("debt_id","paid_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "debt_user_direction_idx" ON "debt" ("user_id","direction");--> statement-breakpoint
CREATE INDEX "debt_user_due_date_idx" ON "debt" ("user_id","due_date");--> statement-breakpoint
ALTER TABLE "debt_payment" ADD CONSTRAINT "debt_payment_debt_id_debt_id_fkey" FOREIGN KEY ("debt_id") REFERENCES "debt"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "debt_payment" ADD CONSTRAINT "debt_payment_transaction_id_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transaction"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "debt" ADD CONSTRAINT "debt_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "debt" ADD CONSTRAINT "debt_transaction_id_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transaction"("id") ON DELETE SET NULL;