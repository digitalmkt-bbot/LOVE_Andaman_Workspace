/* A file as legacy sends it to POST /v1/attachments (ops/38 upload): a FileReader data URL's base64, and an image made smaller first
   (legacy _bkV2DownscaleImage: at most maxDim px on its long side, JPEG 0.92; null when the browser cannot read it). Shared by the
   By trip slip uploads (§vue7h); the booking form keeps its own copy (useBookingForm). */

export function readB64(blob: Blob): Promise<string> {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = () => rej(fr.error); fr.readAsDataURL(blob); });
}

export function downscale(file: File, maxDim: number): Promise<Blob | null> {
  return new Promise((res) => {
    try {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, sc = Math.min(1, maxDim / Math.max(w, h || 1));
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
        const cx = c.getContext('2d'); if (!cx) { URL.revokeObjectURL(url); res(null); return; }
        cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => { URL.revokeObjectURL(url); res(b); }, 'image/jpeg', 0.92);
      };
      img.onerror = () => { URL.revokeObjectURL(url); res(null); };
      img.src = url;
    } catch { res(null); }
  });
}

/** legacy pckSlipUpload's file step: an image at most 1600 px as `<name>.jpg`, else the file as it is · {big: name} over 6 MB
    (each caller says it in its legacy words) */
export async function slipFile(file: File): Promise<{ blob: Blob; mime: string; name: string } | { big: string }> {
  let blob: Blob = file, mime = file.type || 'application/octet-stream', name = file.name || 'file';
  if (/^image\//.test(file.type || '')) {
    const b = await downscale(file, 1600);
    if (b) { blob = b; mime = 'image/jpeg'; name = (file.name || 'slip').replace(/\.[^.]+$/, '') + '.jpg'; }
    else { mime = file.type; name = file.name || 'slip'; }
  }
  if (blob.size > 6 * 1024 * 1024) return { big: name };
  return { blob, mime, name };
}
