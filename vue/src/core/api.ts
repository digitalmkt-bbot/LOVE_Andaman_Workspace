/* The only way Vue code talks to operation-backend: through window.laOps (allotment_v2/js/ops/00-ops-core.js),
   so the bearer token, the 401 → login bounce, the shared GET cache, If-Match on booking writes, the one-at-a-time
   write queue and the red refusal toast are the same as on the legacy screens. Never call fetch() from Vue. */

function ops(): LaOps {
  const o = window.laOps;
  if (!o) throw new Error('laOps is not loaded (js/ops/00-ops-core.js)');
  return o;
}

export const api = {
  /** true once the user is logged in to operation-backend */
  enabled: (): boolean => !!window.laOps && window.laOps.enabled(),
  get: <T>(path: string, query?: Record<string, unknown>) => ops().get(path, query) as Promise<T>,
  post: <T>(path: string, body?: unknown) => ops().post(path, body) as Promise<T>,
  patch: <T>(path: string, body?: unknown) => ops().patch(path, body) as Promise<T>,
  del: <T>(path: string) => ops().del(path) as Promise<T>,
  /** a booking write: sends If-Match with the version read; a 409 stale_version reloads that booking */
  bookingWrite: <T>(method: string, path: string, bk: { opsId?: string; opsVersion?: number } | null, body?: unknown) =>
    ops().bookingWrite(method, path, bk, body) as Promise<T>,
  /** a seat-lock write (ops/30-ops-locks.js W): If-Match = the lock's version read, body {} when none · not a booking, so a
      409 stale_version reloads nothing here: the screen reads the locks again */
  lockWrite: <T>(method: string, path: string, version: number | null | undefined, body?: unknown) =>
    ops().call(method, path, body === undefined ? {} : body, version != null ? { 'If-Match': '"' + version + '"' } : {}) as Promise<T>,
  /** one request as legacy's adapter sends it with laOps.call (a day-of dispatch write: no If-Match, CLAUDE.md §1) */
  call: <T>(method: string, path: string, body?: unknown, headers?: Record<string, string>) => ops().call(method, path, body, headers) as Promise<T>,
  /** one write at a time, in order · never call queue() from inside a queued fn (deadlock) */
  queue: <T>(fn: () => Promise<T>) => ops().queue(fn),
  /** the server's refusal as a red toast */
  fail: (title: string, err: unknown) => ops().fail(title, err),
  /** the app's save toast (legacy laSaveToast) */
  toast: (o: Parameters<LaOps['toast']>[0]) => { try { ops().toast(o); } catch { /* no toast */ } },
  /** after a save: every screen, legacy and Vue, reads again (laOps.wrote) */
  wrote: (kind: string) => { try { ops().wrote(kind); } catch { /* none */ } },
};

/** today in Thailand (UTC+7) as YYYY-MM-DD · same clock as the server's reports */
export function todayTh(now: Date = new Date()): string {
  return new Date(now.getTime() + 7 * 3600e3).toISOString().slice(0, 10);
}
