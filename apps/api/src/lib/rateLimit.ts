/**
 * Fixed-window rate limiter backed by Cloudflare KV.
 * The window starts on the first attempt and does not slide.
 */
export async function checkRateLimit(
  kv: KVNamespace,
  key: string,
  max: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number }> {
  const kvKey = `rate:${key}`;
  const now = Math.floor(Date.now() / 1000);
  const raw = await kv.get(kvKey);

  let count = 0;
  let expiresAt = now + windowSeconds;

  if (raw) {
    const parts = raw.split("|");
    const storedCount = parseInt(parts[0], 10);
    const storedExpiry = parseInt(parts[1], 10);

    if (storedExpiry > now) {
      count = storedCount;
      expiresAt = storedExpiry;
    }
  }

  if (count >= max) {
    return { allowed: false, remaining: 0 };
  }

  const newCount = count + 1;
  const ttl = Math.max(1, expiresAt - now);
  await kv.put(kvKey, `${newCount}|${expiresAt}`, { expirationTtl: ttl });

  return { allowed: true, remaining: max - newCount };
}
