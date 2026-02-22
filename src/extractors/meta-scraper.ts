// DEFERRED — v1 uses Data Dragon data only for meta context.
// This file is a placeholder for future win-rate scraping from U.GG, LoLalytics, etc.
//
// Future implementation would:
// 1. Scrape public statistics pages for win rates, pick rates, tier rankings
// 2. Parse structured data tables from HTML
// 3. Return normalized meta data for the transformer
//
// For now, meta-context.ts generates context from Data Dragon stats alone.

export async function fetchMetaData(_version: string): Promise<null> {
  console.log('[MetaScraper] Deferred — no scraping in v1');
  return null;
}
