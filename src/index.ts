import cron from 'node-cron';
import fs from 'fs';
import path from 'path';
import { config, validateConfig } from './config';
import { connectRedis, setCurrentPatchVersion, disconnectRedis } from './redis';
import { detectPatch } from './patch-detector';
import { fetchChampions, fetchItems } from './extractors/data-dragon';
import { transformChampions } from './transformers/champion';
import { transformItems } from './transformers/item';
import { generateMetaContext } from './transformers/meta-context';
import { deliverToOpenAI } from './delivery';

function log(msg: string) {
  console.log(`[${new Date().toISOString()}] ${msg}`);
}

async function runPipeline(force = false): Promise<void> {
  log('=== LoL Data Pipeline Starting ===');

  // 1. Detect patch
  const patch = await detectPatch();
  if (!patch.changed && !force) {
    log(`No new patch — still on ${patch.newVersion}. Skipping.`);
    return;
  }

  const version = patch.newVersion;
  log(`Processing patch ${version}${force ? ' (forced)' : ''}`);

  // 2. Extract
  const [champions, items] = await Promise.all([
    fetchChampions(version),
    fetchItems(version),
  ]);

  // 3. Transform
  const champTrimmed = transformChampions(champions);
  const itemTrimmed = transformItems(items);
  const metaContext = generateMetaContext(version, champTrimmed, itemTrimmed);

  // 4. Write output files
  fs.mkdirSync(config.outputDir, { recursive: true });

  const champPath = path.join(config.outputDir, 'champion-trimmed.json');
  const itemPath = path.join(config.outputDir, 'item-trimmed.json');
  const metaPath = path.join(config.outputDir, 'meta-context.txt');

  fs.writeFileSync(champPath, JSON.stringify(champTrimmed, null, 2));
  fs.writeFileSync(itemPath, JSON.stringify(itemTrimmed, null, 2));
  fs.writeFileSync(metaPath, metaContext);

  log(`Output written to ${config.outputDir}`);
  log(`  champion-trimmed.json: ${champTrimmed.length} champions`);
  log(`  item-trimmed.json: ${itemTrimmed.length} items`);
  log(`  meta-context.txt: ${metaContext.length} chars`);

  // 5. Deliver to OpenAI
  const delivered = await deliverToOpenAI(version);
  if (delivered) {
    log('Files uploaded to OpenAI successfully');
  }

  // 6. Update stored version
  await setCurrentPatchVersion(version);
  log(`=== Pipeline complete for patch ${version} ===`);
}

async function main(): Promise<void> {
  validateConfig();

  // Try Redis — pipeline works without it (just no caching)
  const redisOk = await connectRedis();
  if (!redisOk) {
    log('Running without Redis — no version caching or data cache');
  }

  // Check for --force flag
  const force = process.argv.includes('--force');

  // Run immediately
  try {
    await runPipeline(force);
  } catch (err: any) {
    console.error('[Pipeline] Error:', err.message);
  }

  // If --once flag, exit after single run
  if (process.argv.includes('--once')) {
    log('Single run complete (--once). Exiting.');
    await disconnectRedis();
    process.exit(0);
  }

  // Schedule recurring runs
  const cronExpr = `0 */${config.pollIntervalHours} * * *`;
  log(`Scheduling pipeline every ${config.pollIntervalHours} hours (cron: ${cronExpr})`);

  cron.schedule(cronExpr, async () => {
    try {
      await runPipeline();
    } catch (err: any) {
      console.error('[Pipeline] Scheduled run error:', err.message);
    }
  });

  // Graceful shutdown
  const shutdown = async () => {
    log('Shutting down...');
    await disconnectRedis();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
