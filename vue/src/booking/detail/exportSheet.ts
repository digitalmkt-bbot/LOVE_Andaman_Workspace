/* Copy as image / Save PNG / Save PDF / Print of the booking sheet (legacy bkVcCopy, bkVcSavePng, bkVcSavePdf, bkVcPrint).
   The picture is made from the sheet Vue has drawn, laid out off-screen at its fixed 900px (no screen zoom), so it is the same
   on every screen. The two libraries are legacy's (same cdnjs URLs and script ids: a page that loaded them once does not again). */

const H2C = { id: 'vj-h2c', src: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js' };
const JSPDF = { id: 'bkvc-jspdf', src: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js' };

type W = Window & { html2canvas?: (el: HTMLElement, o: Record<string, unknown>) => Promise<HTMLCanvasElement>; jspdf?: { jsPDF: new (o: Record<string, unknown>) => { addImage: (...a: unknown[]) => void; save: (n: string) => void } } };
const w = () => window as W;

function load(lib: { id: string; src: string }, ready: () => boolean): Promise<void> {
  return new Promise((res, rej) => {
    if (ready()) { res(); return; }
    let s = document.getElementById(lib.id) as HTMLScriptElement | null;
    if (!s) { s = document.createElement('script'); s.id = lib.id; s.src = lib.src; document.body.appendChild(s); }
    s.addEventListener('load', () => (ready() ? res() : rej(new Error('library did not start'))));
    s.addEventListener('error', () => { try { s!.remove(); } catch { /* gone */ } rej(new Error('could not load the image library (internet needed)')); });
  });
}

/** "<voucher or code>-<agent|guest>-copy.<ext>" (legacy bkVcFileName) */
export function sheetFileName(ref: string, mode: 'agent' | 'guest', ext: string): string {
  return String(ref || 'booking').replace(/[^A-Za-z0-9._-]+/g, '-') + '-' + mode + '-copy.' + ext;
}

function canvasOf(doc: HTMLElement): Promise<HTMLCanvasElement> {
  return load(H2C, () => !!w().html2canvas).then(() => {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-99999px;top:0;width:948px;background:#fff;padding:24px;box-sizing:border-box;z-index:-1';
    const copy = doc.cloneNode(true) as HTMLElement;
    copy.style.removeProperty('zoom');
    host.appendChild(copy);
    document.body.appendChild(host);
    const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
    const wait = fonts ? fonts.ready.catch(() => undefined) : Promise.resolve();
    return wait.then(() => w().html2canvas!(host, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: 1000 }))
      .then((c) => { host.remove(); return c; }, (e) => { host.remove(); throw e; });
  });
}
function blobOf(doc: HTMLElement): Promise<Blob> {
  return canvasOf(doc).then((c) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('empty image'))), 'image/png')));
}
function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** 'copied' | 'saved' (the browser refused the clipboard: saved as a file) */
export async function copySheet(doc: HTMLElement, name: string): Promise<'copied' | 'saved'> {
  const p = blobOf(doc);
  const CI = (window as Window & { ClipboardItem?: new (o: Record<string, Promise<Blob>>) => unknown }).ClipboardItem;
  if (navigator.clipboard && CI) {
    try { await navigator.clipboard.write([new CI({ 'image/png': p }) as ClipboardItem]); return 'copied'; } catch { /* fall back to a file */ }
  }
  download(await p, name);
  return 'saved';
}
export async function savePng(doc: HTMLElement, name: string): Promise<void> { download(await blobOf(doc), name); }
export async function savePdf(doc: HTMLElement, name: string): Promise<void> {
  const [c] = await Promise.all([canvasOf(doc), load(JSPDF, () => !!(w().jspdf && w().jspdf!.jsPDF))]);
  const pdf = new (w().jspdf!.jsPDF)({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let W = 190, H = W * c.height / c.width; if (H > 277) { W = W * 277 / H; H = 277; }   // one A4 page · a long sheet shrinks to fit
  pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', (210 - W) / 2, 10, W, H);
  pdf.save(name);
}
/** false when the browser blocked the print window */
export function printSheet(doc: HTMLElement, title: string): boolean {
  const win = window.open('', '_blank'); if (!win) return false;
  const copy = doc.cloneNode(true) as HTMLElement; copy.style.removeProperty('zoom');
  win.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + title.replace(/[<>&"]/g, '') + '</title>'
    + '<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=IBM+Plex+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet">'
    + '<style>@page{size:A4;margin:10mm}body{margin:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}.bkvc2-doc{margin:0 auto;zoom:.8}</style></head><body>'
    + copy.outerHTML + '<scr' + 'ipt>window.onload=function(){ setTimeout(function(){ window.print(); },400); };</scr' + 'ipt></body></html>');
  win.document.close(); win.focus();
  return true;
}
