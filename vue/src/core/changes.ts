/* Data-changed notices for Vue screens.
   There is no new event bus: legacy already has one in laOps (00-ops-core.js). laOps.wrote(kind) runs after every
   save made in this window AND after every other person's save that reaches it through /v1/changes ('remote:…'),
   and laOps.writeDays(kind) names the service dates a remote save touched. A Vue screen subscribes here and reads
   again what it shows; legacy screens keep listening to the same feed, so both tabs show the same server data.
   laOps.onWrite has no unsubscribe, so this module registers once and keeps its own subscriber list. */

export interface DataChange {
  /** the kind laOps reported, e.g. 'booking' or 'remote:booking' */
  kind: string;
  /** a save made in this window (not someone else's) */
  own: boolean;
  /** the service dates it touched, or null = could be any day */
  days: string[] | null;
}

type Listener = (c: DataChange) => void;
const listeners = new Set<Listener>();
let hooked = false;

function hook(): void {
  if (hooked || !window.laOps) return;
  hooked = true;
  const o = window.laOps;
  o.onWrite((kind: string) => {
    const k = String(kind || '');
    const own = typeof o.ownWrite === 'function' ? o.ownWrite(k) : !k.startsWith('remote:');
    let days: string[] | null = null;
    try { days = typeof o.writeDays === 'function' ? o.writeDays(k) : null; } catch { days = null; }
    const c: DataChange = { kind: k, own, days };
    listeners.forEach((fn) => { try { fn(c); } catch (e) { console.warn('[laVue] change listener failed', e); } });
  });
}

/** call fn after each save (own or remote) · returns the unsubscribe */
export function onDataChange(fn: Listener): () => void {
  hook();
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** whether a change can touch a month (YYYY-MM): unknown days count as yes */
export function touchesMonth(c: DataChange, ym: string): boolean {
  return !c.days || c.days.some((d) => d.startsWith(ym));
}

/** test hook */
export function _resetChangesForTest(): void { listeners.clear(); hooked = false; }
