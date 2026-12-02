/* §vue7n · legacy bookingV2ApproveBooking as the approvals tab runs it (ops/40 on the server), shared by the รออนุมัติ tab and By trip's
   waiting rows: the "no real seat" question when the server's impact says a day is over the registered seats, then the approve question
   with the seats after approval (GET /v1/bookings/{id}/approval-impact), POST /v1/bookings/{id}/approve with If-Match, and the toast.
   Server first: nothing on screen changes until the server said yes (useApprovals.command → wrote('booking')). */
import { api } from '../../core/api';
import { t } from '../../core/i18n';
import { useApprovals } from '../stores/useApprovals';
import { impactText, pendLabel, type PendingCard } from './approvals';

/** true once the server approved it */
export async function approveFlow(c: PendingCard): Promise<boolean> {
  const A = useApprovals();
  const label = /discount/.test(c.reason) ? (/over_cap/.test(c.reason) ? 'over cap + discount' : 'discount') : pendLabel(c.reason, t);
  const imp = await A.impact(c.serverId);
  const noSeat = imp.filter((o) => o.over_licence > 0);
  if (noSeat.length && !confirm('! This booking has no real seat behind it\n'
    + noSeat.map((o) => (o.route_name || o.route_id) + ' ' + o.service_date + ': over the registered seats by ' + o.over_licence).join('\n')
    + '\n\nYou can approve, but add a boat in Boat Operation before the trip.\nApprove anyway?')) return false;
  if (!confirm('Approve booking ' + c.key + ' (' + label + ')?' + impactText(imp))) return false;
  const j = await A.command('approve', c);
  if (!j) return false;
  const over = (j.warnings ?? []).filter((w) => w.code === 'over_licence');
  api.toast(over.length
    ? { kind: 'pending', title: "Approved past the boats' registered seats · add a boat before the trip", id: c.key, status: 'CHECK', sub: over.map((w) => w.route_id + ' ' + w.service_date + ': ' + w.over_by + ' over').join(' · '), dur: 12000 }
    : { kind: 'success', title: 'Approved', id: c.key, status: 'CONFIRMED' });
  return true;
}
