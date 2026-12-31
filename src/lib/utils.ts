export const cx = (...classes: Array<string | false | null | undefined>): string =>
  classes.filter(Boolean).join(' ');

export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const dateFmt = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'short', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('uk-UA', { hour: '2-digit', minute: '2-digit' });

export const formatDate = (ms: number): string => dateFmt.format(ms);
export const formatDateTime = (ms: number): string => `${dateFmt.format(ms)}, ${timeFmt.format(ms)}`;
export const formatPercent = (ratio: number): string => `${Math.round(ratio * 100)}%`;

/** Ukrainian plural: pluralUk(5, ['партія', 'партії', 'партій']). */
export function pluralUk(n: number, forms: readonly [string, string, string]): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const isOneOf = <T extends string>(v: unknown, list: readonly T[]): v is T =>
  typeof v === 'string' && (list as readonly string[]).includes(v);

/** Returns the key with the highest value (or null if all are 0). */
export function topKey<K extends string>(rec: Record<K, number>): K | null {
  let best: K | null = null;
  let bestVal = 0;
  for (const key of Object.keys(rec) as K[]) {
    if (rec[key] > bestVal) {
      best = key;
      bestVal = rec[key];
    }
  }
  return best;
}
