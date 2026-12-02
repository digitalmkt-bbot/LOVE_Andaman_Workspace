/* §vue7h · an agent's colour from By trip's Agency cell (legacy bookingV2AgentColorEdit / bookingV2AgentColorSet), sent as ops/16 setColour does:
     PATCH /v1/agents/{id} {color: '#rrggbb' | null}   in the queue, no If-Match (ops/16 write → laOps.call) · wrote agents ·
                                                       refused: 'Could not save agent colour'
   A swatch, the custom colour or สีอัตโนมัติ (null) in the popover; Alt-click on the cell = สีอัตโนมัติ at once, as legacy. */
import { api } from '../../core/api';

/** legacy BKV2_AGENT_PALETTE (08-app.js) */
export const AGENT_PALETTE = ['#9b59b6', '#27ae60', '#e08283', '#f1c40f', '#2e86de', '#7B3FA0', '#16a085', '#e67e22', '#C0563B', '#2c7a45', '#d35400', '#8e44ad', '#BA8A2C', '#185FA5', '#0F6E56', '#7f8c8d'];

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
