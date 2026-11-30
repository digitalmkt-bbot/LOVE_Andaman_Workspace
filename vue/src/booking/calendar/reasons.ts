/* How a cancelled trip is drawn, per reason (legacy TCX_R in 08-app.js). Display only: the reason itself and its label
   come from the server (DayFamily.reason / reason_label). */
import type { CancelReason } from './types';

export interface ReasonLook { ic: string; fg: string; bg: string; bd: string; en: string }

export const REASONS: Record<CancelReason, ReasonLook> = {
  weather: { ic: '☁', fg: '#0B4F7A', bg: '#E6F1FB', bd: '#BBD7F0', en: 'Weather' },
  minpax: { ic: '⊘', fg: '#4F3EA3', bg: '#F1EFFB', bd: '#CFC6F2', en: 'Below break-even' },
  boat: { ic: '⚙', fg: '#6B5B3A', bg: '#F4F1EA', bd: '#E2D8C2', en: 'No boat' },
  other: { ic: '✕', fg: '#A32D2D', bg: '#FBE4E0', bd: '#E89A92', en: 'Other' },
};

export function reasonLook(r: CancelReason | null | undefined): ReasonLook {
  return REASONS[r ?? 'other'] ?? REASONS.other;
}
