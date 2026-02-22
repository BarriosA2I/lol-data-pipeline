import { RawItemData } from '../extractors/data-dragon';

export interface TrimmedItem {
  id: string;
  name: string;
  cost: { total: number; sell: number };
  stats: Record<string, number>;
  tags: string[];
  from: string[];
  into: string[];
  description: string;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function transformItems(raw: RawItemData): TrimmedItem[] {
  const items: TrimmedItem[] = [];

  for (const [id, item] of Object.entries(raw)) {
    // Skip non-purchasable and map-specific items (only keep Summoner's Rift)
    if (!item.gold.purchasable) continue;
    if (item.maps && item.maps['11'] === false) continue;

    items.push({
      id,
      name: item.name,
      cost: { total: item.gold.total, sell: item.gold.sell },
      stats: item.stats,
      tags: item.tags,
      from: item.from || [],
      into: item.into || [],
      description: item.plaintext || stripHtml(item.description),
    });
  }

  console.log(`[Transform] Trimmed ${items.length} items (from ${Object.keys(raw).length} total)`);
  return items.sort((a, b) => a.name.localeCompare(b.name));
}
