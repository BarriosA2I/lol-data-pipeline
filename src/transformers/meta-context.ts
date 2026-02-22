import { TrimmedChampion } from './champion';
import { TrimmedItem } from './item';

// Role mapping based on champion tags
const ROLE_MAP: Record<string, string> = {
  Fighter: 'Top / Jungle',
  Tank: 'Top / Support',
  Mage: 'Mid',
  Assassin: 'Mid / Jungle',
  Marksman: 'Bot',
  Support: 'Support',
};

function getRole(tags: string[]): string {
  if (tags.length === 0) return 'Unknown';
  return tags.map((t) => ROLE_MAP[t] || t).join(' / ');
}

function topN<T>(arr: T[], key: (item: T) => number, n: number): T[] {
  return [...arr].sort((a, b) => key(b) - key(a)).slice(0, n);
}

export function generateMetaContext(
  version: string,
  champions: TrimmedChampion[],
  items: TrimmedItem[]
): string {
  const lines: string[] = [];
  const now = new Date().toISOString().split('T')[0];

  lines.push(`# League of Legends Patch ${version} — Data Context`);
  lines.push(`Generated: ${now}`);
  lines.push(`Source: Riot Data Dragon (official static data)`);
  lines.push(`Champions: ${champions.length} | Items: ${items.length}`);
  lines.push('');

  // Champion roster by role
  lines.push('## Champions by Role');
  const roleGroups: Record<string, TrimmedChampion[]> = {};
  for (const champ of champions) {
    for (const tag of champ.tags) {
      const role = ROLE_MAP[tag] || tag;
      if (!roleGroups[role]) roleGroups[role] = [];
      roleGroups[role].push(champ);
    }
  }
  for (const [role, champs] of Object.entries(roleGroups).sort()) {
    lines.push(`### ${role}`);
    lines.push(champs.map((c) => c.name).join(', '));
    lines.push('');
  }

  // Stat rankings
  lines.push('## Champion Stat Rankings (Base Values)');
  const statRankings: [string, string, (c: TrimmedChampion) => number][] = [
    ['Highest Base HP', 'hp', (c) => c.stats.hp],
    ['Highest HP/Level', 'hpperlevel', (c) => c.stats.hpperlevel],
    ['Highest Base AD', 'attackdamage', (c) => c.stats.attackdamage],
    ['Highest Base Armor', 'armor', (c) => c.stats.armor],
    ['Highest Base MR', 'spellblock', (c) => c.stats.spellblock],
    ['Highest Move Speed', 'movespeed', (c) => c.stats.movespeed],
    ['Highest Attack Range', 'attackrange', (c) => c.stats.attackrange],
    ['Highest Base Attack Speed', 'attackspeed', (c) => c.stats.attackspeed],
  ];

  for (const [label, , getter] of statRankings) {
    const top5 = topN(champions, getter, 5);
    lines.push(`### ${label}`);
    for (const c of top5) {
      lines.push(`- ${c.name}: ${getter(c)}`);
    }
    lines.push('');
  }

  // Champion difficulty tiers
  lines.push('## Champion Difficulty Tiers');
  const diffGroups: Record<string, string[]> = { '1-3 Easy': [], '4-6 Medium': [], '7-10 Hard': [] };
  for (const c of champions) {
    const d = c.info.difficulty;
    if (d <= 3) diffGroups['1-3 Easy'].push(c.name);
    else if (d <= 6) diffGroups['4-6 Medium'].push(c.name);
    else diffGroups['7-10 Hard'].push(c.name);
  }
  for (const [tier, names] of Object.entries(diffGroups)) {
    lines.push(`### ${tier}`);
    lines.push(names.join(', '));
    lines.push('');
  }

  // Item categories
  lines.push('## Item Categories');
  const tagGroups: Record<string, TrimmedItem[]> = {};
  for (const item of items) {
    for (const tag of item.tags) {
      if (!tagGroups[tag]) tagGroups[tag] = [];
      tagGroups[tag].push(item);
    }
  }
  for (const [tag, tagItems] of Object.entries(tagGroups).sort()) {
    if (tagItems.length < 2) continue;
    lines.push(`### ${tag}`);
    const sorted = tagItems.sort((a, b) => b.cost.total - a.cost.total);
    for (const item of sorted.slice(0, 10)) {
      lines.push(`- ${item.name} (${item.cost.total}g) — ${item.description || 'No description'}`);
    }
    lines.push('');
  }

  // Most expensive items
  lines.push('## Most Expensive Items');
  const expensive = topN(items, (i) => i.cost.total, 15);
  for (const item of expensive) {
    lines.push(`- ${item.name}: ${item.cost.total}g — ${item.description || ''}`);
  }
  lines.push('');

  // Resource types
  lines.push('## Champion Resource Types');
  const resourceGroups: Record<string, string[]> = {};
  for (const c of champions) {
    const res = c.partype || 'None';
    if (!resourceGroups[res]) resourceGroups[res] = [];
    resourceGroups[res].push(c.name);
  }
  for (const [res, names] of Object.entries(resourceGroups).sort()) {
    lines.push(`### ${res} (${names.length})`);
    lines.push(names.join(', '));
    lines.push('');
  }

  return lines.join('\n');
}
