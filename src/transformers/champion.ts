import { RawChampionData } from '../extractors/data-dragon';

export interface TrimmedChampion {
  id: string;
  name: string;
  title: string;
  tags: string[];
  partype: string;
  info: { attack: number; defense: number; magic: number; difficulty: number };
  stats: Record<string, number>;
}

export function transformChampions(raw: RawChampionData): TrimmedChampion[] {
  const champions: TrimmedChampion[] = [];

  for (const [, champ] of Object.entries(raw)) {
    champions.push({
      id: champ.id,
      name: champ.name,
      title: champ.title,
      tags: champ.tags,
      partype: champ.partype,
      info: champ.info,
      stats: champ.stats,
    });
  }

  console.log(`[Transform] Trimmed ${champions.length} champions`);
  return champions.sort((a, b) => a.name.localeCompare(b.name));
}
