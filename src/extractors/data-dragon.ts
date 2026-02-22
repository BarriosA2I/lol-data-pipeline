import axios from 'axios';
import { config } from '../config';
import { cacheRawData, getCachedData } from '../redis';

export interface RawChampionData {
  [championId: string]: {
    id: string;
    key: string;
    name: string;
    title: string;
    blurb: string;
    tags: string[];
    partype: string;
    info: { attack: number; defense: number; magic: number; difficulty: number };
    image: Record<string, any>;
    stats: Record<string, number>;
    version: string;
  };
}

export interface RawItemData {
  [itemId: string]: {
    name: string;
    description: string;
    colloq: string;
    plaintext: string;
    into?: string[];
    from?: string[];
    image: Record<string, any>;
    gold: { base: number; purchasable: boolean; total: number; sell: number };
    tags: string[];
    maps: Record<string, boolean>;
    stats: Record<string, number>;
    depth?: number;
    effect?: Record<string, string>;
  };
}

export async function fetchChampions(version: string): Promise<RawChampionData> {
  const cacheKey = `lol:${version}:champions_raw`;
  const cached = await getCachedData<RawChampionData>(cacheKey);
  if (cached) {
    console.log(`[DataDragon] Champions cache hit for ${version}`);
    return cached;
  }

  console.log(`[DataDragon] Fetching champions for ${version}...`);
  const url = config.dataDragon.cdnUrl(version, 'champion.json');
  const { data } = await axios.get(url, { timeout: 15000 });

  const champions: RawChampionData = data.data;
  await cacheRawData(cacheKey, champions, 86400 * 7); // 7 day TTL
  console.log(`[DataDragon] Fetched ${Object.keys(champions).length} champions`);
  return champions;
}

export async function fetchItems(version: string): Promise<RawItemData> {
  const cacheKey = `lol:${version}:items_raw`;
  const cached = await getCachedData<RawItemData>(cacheKey);
  if (cached) {
    console.log(`[DataDragon] Items cache hit for ${version}`);
    return cached;
  }

  console.log(`[DataDragon] Fetching items for ${version}...`);
  const url = config.dataDragon.cdnUrl(version, 'item.json');
  const { data } = await axios.get(url, { timeout: 15000 });

  const items: RawItemData = data.data;
  await cacheRawData(cacheKey, items, 86400 * 7);
  console.log(`[DataDragon] Fetched ${Object.keys(items).length} items`);
  return items;
}
