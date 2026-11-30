const Redis = require('ioredis');

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// ── Cache client (general GET/SET) ────────────────────────────────────────────
let _cacheClient = null;

function getCacheClient() {
  if (_cacheClient) return _cacheClient;
  try {
    _cacheClient = new Redis(REDIS_URL, { lazyConnect: true });
    // Suppress unhandled error events – the try/catch on each operation handles them
    _cacheClient.on('error', () => {});
    return _cacheClient;
  } catch {
    return null;
  }
}

// ── BullMQ connection options ─────────────────────────────────────────────────
// BullMQ needs maxRetriesPerRequest: null and its own connection instance.
function getBullMQConnection() {
  try {
    const url = new URL(REDIS_URL);
    return {
      host:     url.hostname || 'localhost',
      port:     parseInt(url.port, 10) || 6379,
      ...(url.password ? { password: decodeURIComponent(url.password) } : {}),
      maxRetriesPerRequest: null,
    };
  } catch {
    return { host: 'localhost', port: 6379, maxRetriesPerRequest: null };
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
async function cacheGet(key) {
  try {
    return await getCacheClient().get(key);
  } catch {
    return null;
  }
}

async function cacheSet(key, value, ttlSeconds = 300) {
  try {
    await getCacheClient().setex(key, ttlSeconds, value);
  } catch { /* Redis unavailable – silently skip */ }
}

async function cacheDel(pattern) {
  try {
    const keys = await getCacheClient().keys(pattern);
    if (keys.length > 0) await getCacheClient().del(...keys);
  } catch { /* ignore */ }
}

/** Build a report cache key for a user */
function reportKey(userId, type, date) {
  return `report:${userId}:${type}:${date}`;
}

/** Invalidate all cached reports for a user (call on reading create/update/delete) */
async function invalidateReportCache(userId) {
  await cacheDel(`report:${userId}:*`);
}

module.exports = { getCacheClient, getBullMQConnection, cacheGet, cacheSet, cacheDel, reportKey, invalidateReportCache };

