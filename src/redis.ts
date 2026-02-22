import Redis from 'ioredis';
import { config } from './config';

let redis: Redis | null = null;

export function getRedis(): Redis {
  if (!redis) {
    redis = new Redis(config.redis.url, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        if (times > 5) return null;
        return Math.min(times * 200, 2000);
      },
      lazyConnect: true,
    });
    redis.on('error', (err) => {
      console.error('[Redis] Connection error:', err.message);
    });
  }
  return redis;
}

export async function connectRedis(): Promise<boolean> {
  try {
    const r = getRedis();
    await r.connect();
    await r.ping();
    console.log('[Redis] Connected');
    return true;
  } catch (err: any) {
    console.warn('[Redis] Not available, running without cache:', err.message);
    return false;
  }
}

export async function getCurrentPatchVersion(): Promise<string | null> {
  try {
    const r = getRedis();
    return await r.get('lol:current_version');
  } catch {
    return null;
  }
}

export async function setCurrentPatchVersion(version: string): Promise<void> {
  try {
    const r = getRedis();
    await r.set('lol:current_version', version);
  } catch (err: any) {
    console.warn('[Redis] Failed to set version:', err.message);
  }
}

export async function cacheRawData(key: string, data: any, ttlSeconds = 86400): Promise<void> {
  try {
    const r = getRedis();
    await r.setex(key, ttlSeconds, JSON.stringify(data));
  } catch (err: any) {
    console.warn('[Redis] Failed to cache:', err.message);
  }
}

export async function getCachedData<T>(key: string): Promise<T | null> {
  try {
    const r = getRedis();
    const val = await r.get(key);
    return val ? JSON.parse(val) : null;
  } catch {
    return null;
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redis && redis.status === 'ready') {
    await redis.quit();
  }
  redis = null;
}
