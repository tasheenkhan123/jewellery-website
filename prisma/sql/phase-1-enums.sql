-- Phase 1: convert plain-text status columns to Postgres enums, keeping the data.
--
-- Why a hand-written script: `prisma db push` can't cast TEXT -> ENUM, so it
-- wants to drop and re-create these columns (losing their values, and
-- silently resetting Product.status to its default 'draft').
--
-- Run once against a database that still has the old TEXT columns:
--   npx prisma db execute --file prisma/sql/phase-1-enums.sql
-- Afterwards `npx prisma db push` should report the DB is already in sync.
--
-- One transaction: if any row holds a value that isn't an enum member, the
-- cast fails and NOTHING is changed.

BEGIN;

CREATE TYPE "ProductStatus"     AS ENUM ('draft', 'published');
CREATE TYPE "Category"          AS ENUM ('rings', 'necklaces', 'earrings');
CREATE TYPE "VariantType"       AS ENUM ('ring_size', 'chain_length', 'default');
CREATE TYPE "PaymentStatus"     AS ENUM ('pending', 'paid', 'failed');
CREATE TYPE "FulfillmentStatus" AS ENUM ('Paid', 'Shipped', 'Delivered', 'Cancelled');

-- Product
ALTER TABLE "Product" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Product" ALTER COLUMN "status"      TYPE "ProductStatus" USING "status"::"ProductStatus";
ALTER TABLE "Product" ALTER COLUMN "status" SET DEFAULT 'draft';
ALTER TABLE "Product" ALTER COLUMN "category"    TYPE "Category"      USING "category"::"Category";
ALTER TABLE "Product" ALTER COLUMN "variantType" TYPE "VariantType"   USING "variantType"::"VariantType";

-- Variant
ALTER TABLE "Variant" ALTER COLUMN "type" TYPE "VariantType" USING "type"::"VariantType";

-- Order
ALTER TABLE "Order" ALTER COLUMN "paymentStatus" DROP DEFAULT;
ALTER TABLE "Order" ALTER COLUMN "paymentStatus" TYPE "PaymentStatus" USING "paymentStatus"::"PaymentStatus";
ALTER TABLE "Order" ALTER COLUMN "paymentStatus" SET DEFAULT 'pending';
ALTER TABLE "Order" ALTER COLUMN "fulfillmentStatus" DROP DEFAULT;
ALTER TABLE "Order" ALTER COLUMN "fulfillmentStatus" TYPE "FulfillmentStatus" USING "fulfillmentStatus"::"FulfillmentStatus";
ALTER TABLE "Order" ALTER COLUMN "fulfillmentStatus" SET DEFAULT 'Paid';

COMMIT;
