/*
# Add city to marketplace listings

## Summary
Marketplace listings gain a dedicated city field so buyers can filter by location.
Until now the city was only part of the free-text address.

## Changes
1. `marketplace_products.city` (text, nullable) - the city where the item is located.
   - Must be between 2 and 80 characters when provided.
   - Existing listings keep a null city; they still appear when no city filter is set.
   - The application requires a city for every new listing.

## Security
- No changes to grants, row level security or policies.

## Notes
1. The column is additive; no data is removed or altered.
2. Safe to re-run: the column is only added if it does not exist.
*/

ALTER TABLE marketplace_products
  ADD COLUMN IF NOT EXISTS city text
  CHECK (city IS NULL OR (char_length(city) >= 2 AND char_length(city) <= 80));

CREATE INDEX IF NOT EXISTS idx_marketplace_products_city ON marketplace_products(city);
