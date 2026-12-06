const PAINT = [
  'display',
  'position',
  'box-sizing',
  'width',
  'height',
  'margin',
  'padding',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-radius',
  'background-color',
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'line-height',
  'letter-spacing',
  'text-align',
  'white-space',
  'opacity',
  'overflow',
  'gap',
  'align-items',
  'justify-content',
  'flex-direction',
];

const MAX_DATA_URL = 160_000;

function limit(dataUrl: string | null): string | null {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  if (dataUrl.length > MAX_DATA_URL) return null;
  return dataUrl;
}

function stripExternalImages(root: Element): void {
  const images = root instanceof HTMLImageElement ? [root] : [];
  root.querySelectorAll('img').forEach((img) => images.push(img));
  for (const img of images) {
    img.removeAttribute('srcset');
    const src = img.getAttribute('src');
    if (!src) continue;
    try {
      const url = new URL(src, window.location.href);
      if (url.origin !== window.location.origin) img.removeAttribute('src');
    } catch {
      img.removeAttribute('src');
    }
  }
}

function inlinePaint(source: Element, clone: Element): void {
  const sources = [source, ...Array.from(source.querySelectorAll('*'))];
  const clones = [clone, ...Array.from(clone.querySelectorAll('*'))];
  const count = Math.min(sources.length, clones.length);
  for (let i = 0; i < count; i += 1) {
    const from = sources[i];
    const to = clones[i];
    if (!(to instanceof Element)) continue;
    const computed = getComputedStyle(from);
    const css = PAINT.map((prop) => `${prop}:${computed.getPropertyValue(prop)}`).join(';');
    to.setAttribute('style', css);
  }
}

async function drawDataUrl(img: CanvasImageSource, width: number, height: number): Promise<string | null> {
  const canvas = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(dpr, dpr);
  ctx.drawImage(img, 0, 0, width, height);
  return limit(canvas.toDataURL('image/jpeg', 0.7));
}

async function rasterize(element: Element): Promise<string | null> {
  const rect = element.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return null;
  if (element.querySelectorAll('*').length > 400) return null;
  const clone = element.cloneNode(true);
  if (!(clone instanceof Element)) return null;
  inlinePaint(element, clone);
  clone.querySelectorAll('script, iframe, object, embed, video, audio, canvas, link').forEach((node) => node.remove());
  stripExternalImages(clone);

  const ratio = Math.min(1, 720 / rect.width);
  const width = Math.max(1, Math.round(rect.width * ratio));
  const height = Math.max(1, Math.round(rect.height * ratio));
  const serialized = new XMLSerializer().serializeToString(clone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${rect.width}px;height:${rect.height}px;transform:scale(${ratio});transform-origin:top left;background:#fff">${serialized}</div></foreignObject></svg>`;
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    const loaded = new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('snapshot'));
    });
    img.src = url;
    await Promise.race([
      loaded,
      new Promise<void>((_, reject) => {
        window.setTimeout(() => reject(new Error('snapshot-timeout')), 800);
      }),
    ]);
    return await drawDataUrl(img, width, height);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Best-effort JPEG of an element. Returns null on any failure so note-taking still works.
 * Cross-origin images are stripped so the canvas is not tainted.
 */
export async function captureElement(element: Element): Promise<string | null> {
  try {
    if (!(element instanceof Element)) return null;
    if (typeof document === 'undefined') return null;
    if (element instanceof HTMLCanvasElement) {
      try {
        return limit(element.toDataURL('image/jpeg', 0.72));
      } catch {
        return null;
      }
    }
    if (element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0) {
      try {
        const shot = await drawDataUrl(element, element.naturalWidth, element.naturalHeight);
        if (shot) return shot;
      } catch {
        // Fall through to the generic rasterizer, then to null.
      }
    }
    return await rasterize(element);
  } catch {
    return null;
  }
}
