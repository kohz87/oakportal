-- Agreement fee lines carry billing timing, postpaid trigger, tiers and an explicit "included" flag; client service fee lines carry "included".
ALTER TABLE "ServiceAgreementFeeLine" ADD COLUMN "billingTiming" "BillingTiming" NOT NULL DEFAULT 'PREPAID',
ADD COLUMN "postpaidTrigger" VARCHAR(60),
ADD COLUMN "tieredPricing" JSONB,
ADD COLUMN "isIncluded" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "ClientServiceFeeLine" ADD COLUMN "isIncluded" BOOLEAN NOT NULL DEFAULT false;
