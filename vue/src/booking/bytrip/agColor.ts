/* §vue7h · an agent's colour from By trip's Agency cell (legacy bookingV2AgentColorEdit / bookingV2AgentColorSet), sent as ops/16 setColour does:
     PATCH /v1/agents/{id} {color: '#rrggbb' | null}   in the queue, no If-Match (ops/16 write → laOps.call) · wrote agents ·
                                                       refused: 'Could not save agent colour'
   A swatch, the custom colour or สีอัตโนมัติ (null) in the popover; Alt-click on the cell = สีอัตโนมัติ at once, as legacy. */
import { api } from '../../core/api';

/** legacy BKV2_AGENT_PALETTE (08-app.js) */
export const AGENT_PALETTE = ['#9b59b6', '#27ae60', '#e08283', '#f1c40f', '#2e86de', '#7B3FA0', '#16a085', '#e67e22', '#C0563B', '#2c7a45', '#d35400', '#8e44ad', '#BA8A2C', '#185FA5', '#0F6E56', '#7f8c8d'];

/** legacy bookingV2AgentColor: the agent's own colour, else one picked from its id (what สีอัตโนมัติ / Alt-click shows after the server stores null) */
export function agentColour(id: string, own?: string | null): string {
  if (own) return own;
  const s = String(id || ''); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return AGENT_PALETTE[h % AGENT_PALETTE.length];
}

/** legacy bookingV2ContrastInk (§inkOn): the ink on an agent's colour, white or #2c2c2a, whichever has the higher contrast */
export function agentInk(hex: string): string {
  const m = String(hex || '').replace('#', ''); if (m.length < 6) return '#fff';
  const lum = (r: number, g: number, b: number): number => { const f = (x: number): number => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a: number, b: number): number => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const L = lum(parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16));
  return ratio(L, lum(255, 255, 255)) >= ratio(L, lum(0x2c, 0x2c, 0x2a)) ? '#fff' : '#2c2c2a';
}

/** the colours agents use now (legacy: SB_AGENTS' colours, here the agents GET /v1/agents answered), each once, in that order */
export const usedColours = (agents: Record<string, { color?: string | null }>): string[] => [...new Set(Object.values(agents).map((a) => a && a.color).filter((c): c is string => !!c))];

export interface ColourIO { call(method: string, path: string, body?: unknown): Promise<unknown>; queue<T>(fn: () => Promise<T>): Promise<T>; fail(title: string, e: unknown): void; wrote(kind: string): void }
export function pageIO(): ColourIO { return { call: (m, p, b) => api.call(m, p, b), queue: (fn) => api.queue(fn), fail: (t, e) => api.fail(t, e), wrote: (k) => api.wrote(k) }; }
/** ops/16 setColour: true once the server saved it */
export async function setColour(io: ColourIO, agentId: string, colour: string | null): Promise<boolean> {
  try {
    await io.queue(() => io.call('PATCH', '/v1/agents/' + encodeURIComponent(agentId), { color: colour || null }));
    io.wrote('agents');
    return true;
  } catch (e) { io.fail('Could not save agent colour', e); return false; }
}
