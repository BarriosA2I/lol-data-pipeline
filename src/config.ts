import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

export const config = {
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    projectId: process.env.OPENAI_PROJECT_ID || '',
  },
  dataDragon: {
    base: 'https://ddragon.leagueoflegends.com',
    versionsUrl: 'https://ddragon.leagueoflegends.com/api/versions.json',
    cdnUrl: (version: string, file: string) =>
      `https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/${file}`,
  },
  pollIntervalHours: parseInt(process.env.POLL_INTERVAL_HOURS || '24', 10),
  logLevel: process.env.LOG_LEVEL || 'info',
  outputDir: path.resolve(__dirname, '..', 'output'),
};

export function validateConfig(): void {
  if (!config.openai.apiKey) {
    console.warn('[WARN] OPENAI_API_KEY not set — delivery will be skipped');
  }
}
