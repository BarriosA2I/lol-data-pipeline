import axios from 'axios';
import { config } from './config';
import { getCurrentPatchVersion } from './redis';

export interface PatchResult {
  changed: boolean;
  newVersion: string;
  oldVersion: string | null;
}

export async function detectPatch(): Promise<PatchResult> {
  console.log('[PatchDetector] Checking for new patch...');

  const { data: versions } = await axios.get<string[]>(config.dataDragon.versionsUrl, {
    timeout: 10000,
  });

  if (!Array.isArray(versions) || versions.length === 0) {
    throw new Error('Invalid versions response from Data Dragon');
  }

  const newVersion = versions[0];
  const oldVersion = await getCurrentPatchVersion();

  if (oldVersion === newVersion) {
    console.log(`[PatchDetector] No change — still on ${newVersion}`);
    return { changed: false, newVersion, oldVersion };
  }

  console.log(`[PatchDetector] New patch detected: ${oldVersion || '(none)'} → ${newVersion}`);
  return { changed: true, newVersion, oldVersion };
}
