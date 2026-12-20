// Contador global para la portada (prueba social). Solo guarda sumas: nada de tableros, textos, IP ni personas.
import { DurableObject } from 'cloudflare:workers';

export type StatKey = 'boards' | 'notes' | 'votes' | 'people';
export const STAT_KEYS: StatKey[] = ['boards', 'notes', 'votes', 'people'];
export type StatDelta = Partial<Record<StatKey, number>>;

export interface StatsSnapshot {
  total: Record<StatKey, number>;
  /** Lo sumado hoy (día UTC). */
  today: Record<StatKey, number>;
  /** Momento de la lectura, para que el cliente sepa si los datos son recientes. */
  at: number;
}

const day = (now: number) => new Date(now).toISOString().slice(0, 10);
const zero = (): Record<StatKey, number> => ({ boards: 0, notes: 0, votes: 0, people: 0 });

export class Stats extends DurableObject {
  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never);
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec(
        `CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, k TEXT NOT NULL, v INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))`
      );
    });
  }

  /** Suma los cambios a la fila total ('*') y a la del día. */
  async add(delta: StatDelta): Promise<void> {
    const d = day(Date.now());
    for (const k of STAT_KEYS) {
      const n = Math.floor(Number(delta[k] ?? 0));
      if (!(n > 0) || n > 10_000) continue;
      for (const row of ['*', d]) {
        this.ctx.storage.sql.exec(
          `INSERT INTO counts (day, k, v) VALUES (?, ?, ?) ON CONFLICT (day, k) DO UPDATE SET v = v + excluded.v`,
          row,
          k,
          n
        );
      }
    }
    // Solo hacen falta el total y los últimos días.
    const old = day(Date.now() - 3 * 86_400_000);
    this.ctx.storage.sql.exec(`DELETE FROM counts WHERE day <> '*' AND day < ?`, old);
  }

  async read(): Promise<StatsSnapshot> {
    const now = Date.now();
    const total = zero();
    const today = zero();
    const rows = this.ctx.storage.sql.exec<{ day: string; k: string; v: number }>(
      `SELECT day, k, v FROM counts WHERE day IN ('*', ?)`,
      day(now)
    );
    for (const r of rows) {
      if (!STAT_KEYS.includes(r.k as StatKey)) continue;
      (r.day === '*' ? total : today)[r.k as StatKey] = r.v;
    }
    return { total, today, at: now };
  }
}
