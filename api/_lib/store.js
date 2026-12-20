import { Redis } from '@upstash/redis';

const memoryStore = globalThis.__PLAN_STORE__ || (globalThis.__PLAN_STORE__ = {});

function getRedis() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return new Redis({ url, token });
  }
  return null;
}

export async function getPlanState(planId) {
  const key = `plan:${planId}`;
  const redis = getRedis();
  if (redis) {
    const val = await redis.get(key);
    return val || { status: 'available', downloaded: false };
  }
  return memoryStore[key] || { status: 'available', downloaded: false };
}

export async function setPlanState(planId, state) {
  const key = `plan:${planId}`;
  const redis = getRedis();
  if (redis) {
    await redis.set(key, state);
    return state;
  }
  memoryStore[key] = state;
  return state;
}

export async function getAllSoldStatuses() {
  const redis = getRedis();
  const sold = {};
  const ids = Array.from({ length: 30 }, (_, i) => String(i + 1));
  if (redis) {
    const keys = ids.map(id => `plan:${id}`);
    const vals = await redis.mget(...keys);
    ids.forEach((id, idx) => {
      const v = vals[idx];
      if (v && (v.status === 'sold' || v.downloaded === true)) {
        sold[id] = true;
      }
    });
    return sold;
  }
  ids.forEach(id => {
    const v = memoryStore[`plan:${id}`];
    if (v && (v.status === 'sold' || v.downloaded === true)) {
      sold[id] = true;
    }
  });
  return sold;
}
