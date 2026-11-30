/* The approvals queue (legacy bookingV2RenderApprovals on operation-backend): bookings waiting for a manager's approval
   (GET /v1/bookings?status=pending_approval) and the newest decided ones (GET /v1/bookings/approvals/recent). Every figure is
   the server's approvals[] entry: why it waits (over_capacity / discount / closed_day / b2c_hold), the days over the allotment
   and the registered seats left when it was asked. */

export interface ApprovalDay { route_id: string; service_date: string; need?: number; over_by?: number; licensed_free?: number | null }
export interface ApprovalEntry {
  kind: string; status: string; reason?: string | null; over_capacity?: boolean; over_total?: number | null; discount?: number | null;
  requested_by?: string | null; requested_at?: string | null; decided_by?: string | null; decided_at?: string | null; note?: string | null;
  days?: ApprovalDay[];
}
export interface ApprovalBooking {
  id: string; external_id?: string | null; version?: number; status: string; agent_id?: string | null; lead_pax?: string | null;
  approvals?: ApprovalEntry[];
}

/** the entry legacy shows: the pending one of that kind, else the newest (40-ops-bookings.js latestOf) */
export function latestOf(list: ApprovalEntry[] | undefined, kind: string): ApprovalEntry | null {
  const mine = (list ?? []).filter((a) => a && a.kind === kind);
  for (let i = mine.length - 1; i >= 0; i--) if (mine[i].status === 'pending') return mine[i];
  return mine.length ? mine[mine.length - 1] : null;
}

export interface OverRow { name: string; date: string; need: number; overBy: number; licFree: string }
export interface PendingCard {
  key: string; serverId: string; version: number | null; lead: string; agent: string;
  hasCap: boolean; totOver: number; discount: number; reason: string;
  requestedBy: string; requestedAt: string; over: OverRow[];
}
export interface DecidedRow { key: string; lead: string; ok: boolean; by: string; at: string }

export function pendingCard(b: ApprovalBooking, agentName: (id: string) => string, routeName: (id: string) => string): PendingCard {
  const a = latestOf(b.approvals, 'approval');
  const over = a?.over_capacity ? (a.days ?? []).map((d) => ({
    name: routeName(d.route_id), date: d.service_date, need: +(d.need ?? 0) || 0, overBy: +(d.over_by ?? 0) || 0,
    licFree: d.licensed_free != null ? String(+d.licensed_free) : '—',
  })) : [];
  const discount = +(a?.discount ?? 0) || 0;
  const totOver = a?.over_capacity ? (a.over_total != null ? +a.over_total : over.reduce((s, o) => s + o.overBy, 0)) : 0;
  const reason = a?.over_capacity ? (discount > 0 ? 'over_capacity+discount' : 'over_capacity') : (discount > 0 ? 'discount' : String(a?.reason || ''));
  return {
    key: b.external_id || b.id, serverId: b.id, version: b.version ?? null, lead: b.lead_pax || '—', agent: b.agent_id ? agentName(b.agent_id) : '',
    hasCap: over.length > 0 || totOver > 0, totOver, discount, reason,
    requestedBy: a?.requested_by || '-', requestedAt: String(a?.requested_at || '').slice(0, 10), over,
  };
}

/** the newest 15 decided approvals, newest first (legacy's "ประวัติล่าสุด") */
export function decidedRows(list: ApprovalBooking[]): DecidedRow[] {
  return list.map((b) => ({ b, a: latestOf(b.approvals, 'approval') }))
    .filter((x) => x.a && x.a.status && x.a.status !== 'pending')
    .sort((x, y) => String(y.a!.decided_at || '').localeCompare(String(x.a!.decided_at || '')))
    .slice(0, 15)
    .map(({ b, a }) => ({ key: b.external_id || b.id, lead: b.lead_pax || '—', ok: a!.status === 'approved', by: a!.decided_by || '', at: String(a!.decided_at || '').slice(0, 10) }));
}

/** legacy bookingV2PendLabel · tr = laT */
export function pendLabel(reason: string, tr: (th: string) => string = (x) => x): string {
  return reason === 'closed_day' ? tr('ทริปไม่ออกวันนั้น') : reason === 'b2c_hold' ? 'B2C · ' + tr('ระบบพักไว้') : tr('เกิน capacity');
}

/* what approving does to each day (GET /v1/bookings/{id}/approval-impact) */
export interface ImpactRow { route_id: string; route_name?: string; service_date: string; need: number; sellable: number; over_cap: number; over_licence: number }
/** the lines under the approve question (legacy bookingV2ApprovalImpactText, in English) */
export function impactText(rows: ImpactRow[]): string {
  if (!rows.length) return '';
  return '\n\nSeats after approval:\n' + rows.map((o) => {
    const n = (o.route_name || o.route_id) + ' ' + o.service_date + ' · ' + o.need + ' seats';
    return o.over_licence > 0 ? '  ! ' + n + ' - over the registered seats by ' + o.over_licence + ' (no real seat)'
      : o.over_cap > 0 ? '  ! ' + n + ' - over the company quota by ' + o.over_cap + ' (still within the registered seats)'
      : '  ok ' + n + ' - enough seats (' + (o.sellable - o.need) + ' left)';
  }).join('\n');
}
