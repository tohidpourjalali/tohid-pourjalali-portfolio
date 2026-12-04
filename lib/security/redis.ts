import { createClient } from 'redis';
function nativeClient(url: string) {
  return createClient({
    url,
    disableOfflineQueue: true,
    socket: { connectTimeout: 3000, reconnectStrategy: false },
  });
}
export type RedisStore = {
  eval: (script: string, keys: string[], args: string[]) => Promise<unknown>;
};
let connection:
  | {
      url: string;
      client: ReturnType<typeof nativeClient>;
      ready: Promise<unknown>;
    }
  | undefined;
export function createNativeRedisStore(
  url: string,
): RedisStore & { close: () => Promise<void> } {
  const client = nativeClient(url);
  client.on('error', () => {
    /* Do not log endpoints/credentials or visitor content. */
  });
  const ready = client.connect();
  void ready.catch(() => {});
  return {
    async eval(script, keys, args) {
      await ready;
      return client.eval(script, { keys, arguments: args });
    },
    async close() {
      try {
        await ready;
      } catch {
        /* Already closed on failed connect. */
      }
      if (client.isOpen) client.destroy();
    },
  };
}
export function getRedisStore(): RedisStore {
  const url = process.env.REDIS_URL;
  if (url) {
    if (!/^rediss?:\/\//.test(url))
      throw new Error('Invalid Redis configuration');
    if (!connection || connection.url !== url || !connection.client.isOpen) {
      if (connection?.client.isOpen) connection.client.destroy();
      const client = nativeClient(url);
      client.on('error', () => {});
      const ready = client.connect();
      void ready.catch(() => {});
      connection = { url, client, ready };
    }
    const current = connection;
    if (!current) throw new Error('Redis connection unavailable');
    return {
      async eval(script, keys, args) {
        await current.ready;
        return current.client.eval(script, { keys, arguments: args });
      },
    };
  }
  const restUrl = process.env.RATE_LIMIT_REDIS_URL;
  const token = process.env.RATE_LIMIT_REDIS_TOKEN;
  if (!restUrl?.startsWith('https://') || !token)
    throw new Error('Shared Redis is required');
  return {
    async eval(script, keys, args) {
      const response = await fetch(restUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['EVAL', script, keys.length, ...keys, ...args]),
        signal: AbortSignal.timeout(4000),
        cache: 'no-store',
      });
      if (!response.ok) throw new Error('Rate limiter unavailable');
      const result = await response.json();
      if (result.error) throw new Error('Rate limiter unavailable');
      return result.result;
    },
  };
}
// Bound Redis command latency as well as connection time; timeout never grants permission to send.
export async function evaluate(
  store: RedisStore,
  script: string,
  keys: string[],
  args: string[],
): Promise<unknown> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      store.eval(script, keys, args),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Rate limiter timeout')),
          4500,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Process shutdown/test cleanup only. No visitor-facing route calls this. */
export async function closeRedisConnection() {
  const previous = connection;
  connection = undefined;
  if (previous) {
    try {
      await previous.ready;
    } catch {
      /* Failed connection. */
    }
    if (previous.client.isOpen) previous.client.destroy();
  }
}
