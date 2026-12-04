/* §vueD3 · one Vue page opening another on a given place (each page is its own app with its own Pinia, so the request waits here
   until the next page mounts and takes it). The Dashboard (Vue) opens the Booking (Vue) page where legacy's Dashboard opens legacy's:
     a seat-calendar day / a programme row  → By trip on that day (and programme)   legacy bookingV2OpenFiltered(route, date)
     a live booking row                     → that booking's detail                  legacy dashOpenBooking(id) */
export interface BookingOpen { date?: string; route?: string | null; id?: string }

let pending: BookingOpen | null = null;

/** go to the Booking (Vue) page and open it there */
export function openBookingVue(o: BookingOpen): void {
  pending = o;
  try { window.nav?.(document.querySelector('.nav-item[data-view=booking-vue]')); } catch (e) { console.warn('[laVue] open Booking (Vue) failed', e); }
}

/** the Booking (Vue) page, on mount: what it was asked to open, once */
export function takeBookingOpen(): BookingOpen | null {
  const p = pending; pending = null;
  return p;
}
