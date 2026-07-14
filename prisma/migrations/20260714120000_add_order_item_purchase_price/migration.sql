-- Preserve the purchase cost used to calculate profit at the time of sale.
ALTER TABLE "OrderItem" ADD COLUMN "prezzoAcquisto" DECIMAL(10,2);

-- Backfill existing orders with the current product cost where available.
UPDATE "OrderItem" AS oi
SET "prezzoAcquisto" = p."prezzoAcquisto"
FROM "Product" AS p
WHERE oi."productId" = p."id";
