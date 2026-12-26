import url from './assets/wub-logo.webp';

const image = new Image();
image.src = url;

/** Resolves once the logo can be drawn on signs. A missing logo must not stop the tour. */
export const logoReady = image.decode().catch(() => {});

/** Draws the university logo centred on (cx, cy), `w` pixels wide. */
export function drawLogo(x, cx, cy, w) {
  if (!image.naturalWidth) return;
  const h = (w * image.naturalHeight) / image.naturalWidth;
  x.imageSmoothingQuality = 'high'; x.drawImage(image, cx - w / 2, cy - h / 2, w, h);
}
