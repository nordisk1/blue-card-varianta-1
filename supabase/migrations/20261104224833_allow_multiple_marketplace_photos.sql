/*
# Allow 1 to 10 photos per marketplace listing

## Summary
Sellers can upload several photos per listing instead of exactly four, so buyers can inspect tools and materials visually.

## Changes
- `marketplace_products.photos`: the photo count rule changes from exactly 4 to between 1 and 10.
  - The old rule is removed and replaced by a named rule with the new limits.
- Existing listings with 4 photos remain valid.
- The first photo in each listing is used as its cover image.

## Security
- No changes to grants, row level security or policies.

## Notes
1. Relaxing a rule does not remove any data.
2. Safe to re-run: the old rule is dropped only if it exists, and the new rule is added only if it is missing.
*/

ALTER TABLE marketplace_products DROP CONSTRAINT IF EXISTS marketplace_products_photos_check;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'marketplace_products_photos_count_check'
      AND conrelid = 'marketplace_products'::regclass
  ) THEN
    ALTER TABLE marketplace_products
      ADD CONSTRAINT marketplace_products_photos_count_check
      CHECK (array_length(photos, 1) BETWEEN 1 AND 10);
  END IF;
END $$;
