export interface DiscoveryStore {
  get<T>(key: string, now: number): Promise<{ value: T } | undefined>;
  put(key: string, value: unknown, now: number, ttl: number): Promise<void>;
  reserve(key: string, now: number, duration: number, limit: number): Promise<number | undefined>;
  cooldown(source: string): Promise<number>;
  pause(source: string, until: number): Promise<void>;
}

export function createD1DiscoveryStore(db: D1Database): DiscoveryStore {
  return {
    async get<T>(key: string, now: number) {
      const row = await db.prepare(
        "SELECT payload FROM discovery_cache WHERE key = ? AND expires_at > ?",
      ).bind(key, now).first<{ payload: string }>();
      if (!row) return;
      try {
        return { value: JSON.parse(row.payload) as T };
      } catch {
        return undefined;
      }
    },
    async put(key, value, now, ttl) {
      const payload = JSON.stringify(value);
      if (!payload || new TextEncoder().encode(payload).length > 100_000) return;
      await db.batch([
        db.prepare("DELETE FROM discovery_cache WHERE expires_at <= ?").bind(now),
        db.prepare(`INSERT INTO discovery_cache (key, payload, expires_at) VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET payload = excluded.payload, expires_at = excluded.expires_at`)
          .bind(key, payload, now + ttl),
      ]);
    },
    async reserve(key, now, duration, limit) {
      const cutoff = now - duration;
      const reserved = await db.prepare(`INSERT INTO discovery_budget (key, started_at, count)
        VALUES (?1, ?2, 1)
        ON CONFLICT(key) DO UPDATE SET
          started_at = CASE WHEN started_at <= ?3 THEN ?2 ELSE started_at END,
          count = CASE WHEN started_at <= ?3 THEN 1 ELSE count + 1 END
        WHERE started_at <= ?3 OR count < ?4
        RETURNING started_at`).bind(key, now, cutoff, limit).first();
      if (reserved) return;
      const current = await db.prepare("SELECT started_at FROM discovery_budget WHERE key = ?")
        .bind(key).first<{ started_at: number }>();
      return (current?.started_at ?? now) + duration;
    },
    async cooldown(source) {
      const row = await db.prepare('SELECT "until" FROM discovery_cooldown WHERE source = ?')
        .bind(source).first<{ until: number }>();
      return row?.until ?? 0;
    },
    async pause(source, until) {
      await db.prepare(`INSERT INTO discovery_cooldown (source, "until") VALUES (?, ?)
        ON CONFLICT(source) DO UPDATE SET "until" = MAX("until", excluded."until")`)
        .bind(source, until).run();
    },
  };
}

