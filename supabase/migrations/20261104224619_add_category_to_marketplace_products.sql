/*
# Add construction product category to marketplace listings

## Summary
Listings can now be classified into one of three construction-related categories so buyers can filter by type.

## Categories
1. `materials` - Materiale de construcție (cărămidă, ciment, lemn, izolații, etc.)
2. `tools` - Unelte (mașini de găurit, flexuri, scule manuale, etc.)
3. `equipment` - Echipamente de șantier (cofraje, schele, betoniere, etc.)

## Changes
- `marketplace_products.category` (text, nullable, restricted to the three values above).
- Existing listings keep a null category; they appear only when no category filter is selected.
- The application requires a category for every new listing.

## Security
- No changes to grants, row level security or policies.

## Notes
1. Additive change; no data is removed or altered.
2. Safe to re-run: the column and index are only added if they do not exist.
*/

ALTER TABLE marketplace_products
  ADD COLUMN IF NOT EXISTS category text
  CHECK (category IS NULL OR category IN ('materials', 'tools', 'equipment'));

CREATE INDEX IF NOT EXISTS idx_marketplace_products_category ON marketplace_products(category);
