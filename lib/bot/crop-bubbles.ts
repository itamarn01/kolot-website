import sharp from "sharp";

/**
 * Cuts the couple's own message bubbles out of the screenshot they were sent in, with a transparent
 * background: the real thing, pixel for pixel, instead of a re-drawn bubble (lib/bot/review-image.tsx).
 *
 * Gemini says roughly where each bubble is; the exact outline comes from the pixels. A bubble is one flat
 * colour (white, WhatsApp green, a dark-mode grey) around its text, so: find that colour, grow the bubble's
 * edges outwards while rows and columns are still mostly that colour, then everything the wallpaper can't
 * reach from outside (the text, emoji, time, ticks) is bubble. The anti-aliased rim keeps a soft edge.
 */

/** Where Gemini saw a bubble: [ymin, xmin, ymax, xmax], each 0–1000 of the image. */
export type Box = [number, number, number, number];

const NEAR = 16 * 16; // squared RGB distance that still counts as the bubble colour (JPEG noise included)
const FRAC = 0.35; // share of bubble-coloured pixels that marks a row or column as inside the bubble

export async function cropBubbles(input: Buffer, boxes: Box[]): Promise<Buffer | null> {
  const { data: rgb, info } = await sharp(input).rotate().removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  const alpha = new Uint8Array(W * H);
  const colour = Buffer.from(rgb);

  const dist = (i: number, c: number[]) => {
    const r = rgb[3 * i] - c[0];
    const g = rgb[3 * i + 1] - c[1];
    const b = rgb[3 * i + 2] - c[2];
    return r * r + g * g + b * b;
  };

  /** The most common colour in a rectangle (the bubble's background), or null if nothing dominates. */
  function dominant(x0: number, y0: number, x1: number, y1: number): number[] | null {
    const step = Math.max(1, Math.round(Math.sqrt(((x1 - x0) * (y1 - y0)) / 40000)));
    const counts = new Map<number, number>();
    let total = 0;
    for (let y = y0; y < y1; y += step)
      for (let x = x0; x < x1; x += step) {
        const i = 3 * (y * W + x);
        const k = ((rgb[i] >> 3) << 10) | ((rgb[i + 1] >> 3) << 5) | (rgb[i + 2] >> 3);
        counts.set(k, (counts.get(k) ?? 0) + 1);
        total++;
      }
    let best = -1;
    let n = 0;
    for (const [k, c] of counts) if (c > n) [best, n] = [k, c];
    if (best < 0) return null;
    const seed = [((best >> 10) << 3) + 4, (((best >> 5) & 31) << 3) + 4, ((best & 31) << 3) + 4];
    // refine: the mean of everything near that bucket
    const sum = [0, 0, 0];
    let m = 0;
    for (let y = y0; y < y1; y += step)
      for (let x = x0; x < x1; x += step) {
        const i = y * W + x;
        if (dist(i, seed) <= NEAR * 2) {
          sum[0] += rgb[3 * i];
          sum[1] += rgb[3 * i + 1];
          sum[2] += rgb[3 * i + 2];
          m++;
        }
      }
    return m / total >= 0.4 ? sum.map((s) => s / m) : null;
  }

  for (const box of boxes) {
    const bx0 = Math.round((box[1] / 1000) * W);
    const by0 = Math.round((box[0] / 1000) * H);
    const bx1 = Math.round((box[3] / 1000) * W);
    const by1 = Math.round((box[2] / 1000) * H);
    if (bx1 - bx0 < 20 || by1 - by0 < 20 || bx0 < 0 || by0 < 0 || bx1 > W || by1 > H) continue;
    const bw = bx1 - bx0;
    const bh = by1 - by0;
    const C = dominant(bx0 + Math.round(bw * 0.15), by0 + Math.round(bh * 0.15), bx1 - Math.round(bw * 0.15), by1 - Math.round(bh * 0.15));
    if (!C) continue;
    const isC = (x: number, y: number) => dist(y * W + x, C) <= NEAR;

    const colFrac = (x: number, ya: number, yb: number) => {
      const s = Math.max(1, Math.floor((yb - ya) / 300));
      let c = 0;
      let n = 0;
      for (let y = ya; y <= yb; y += s, n++) if (isC(x, y)) c++;
      return c / n;
    };
    const rowFrac = (y: number, xa: number, xb: number) => {
      const s = Math.max(1, Math.floor((xb - xa) / 300));
      let c = 0;
      let n = 0;
      for (let x = xa; x <= xb; x += s, n++) if (isC(x, y)) c++;
      return c / n;
    };

    // left and right edges: from the middle outwards while the columns are still mostly bubble colour.
    // A run of dense letters can dip below that for a few columns, so look a little further before stopping.
    const padX = Math.round(W * 0.06);
    const padY = Math.round(H * 0.04);
    const ahead = Math.round(W * 0.04);
    const limL = Math.max(0, bx0 - padX);
    const limR = Math.min(W - 1, bx1 + padX);
    const passCol = (x: number) => colFrac(x, by0, by1) >= FRAC;
    const edge = (from: number, dir: -1 | 1, lim: number) => {
      let last = from;
      for (let x = from + dir; dir < 0 ? x >= lim : x <= lim; x += dir) {
        if (passCol(x)) last = x;
        else if (Math.abs(x - last) > ahead) break;
      }
      return last;
    };
    const mid = (bx0 + bx1) >> 1;
    const L = edge(mid, -1, limL);
    const R = edge(mid, 1, limR);
    if (L <= limL || R >= limR || R - L < W * 0.1) continue; // the edge melted into the wallpaper

    // top and bottom: runs of rows that are mostly bubble colour (a box may hold several stacked bubbles)
    const top = Math.max(0, by0 - padY);
    const bot = Math.min(H - 1, by1 + padY);
    const minH = Math.round(W * 0.03);
    let start = -1;
    for (let y = top; y <= bot + 1; y++) {
      const pass = y <= bot && rowFrac(y, L, R) >= FRAC;
      if (pass && start < 0) start = y;
      if (!pass && start >= 0) {
        const end = y - 1;
        if (end - start + 1 >= minH && start > top && end < bot && end >= by0 && start <= by1) {
          // the true side edges: the bubble's side padding is bubble colour from top to bottom, while a pale
          // patch of wallpaper (a white dress in a photo) that touched the bubble only covers part of it
          const q = Math.round((end - start) * 0.15);
          let l = L;
          let r = R;
          while (l < r && colFrac(l, start + q, end - q) < 0.85) l++;
          while (r > l && colFrac(r, start + q, end - q) < 0.85) r--;
          if (r - l >= W * 0.1) shape(l, start, r, end, C, isC);
        }
        start = -1;
      }
    }
  }

  /** The exact outline of one bubble whose bounding box is about [L, R] × [T, B]. */
  function shape(L: number, T: number, R: number, B: number, C: number[], isC: (x: number, y: number) => boolean) {
    const m = 2; // the rim may sit a pixel or two past the edge found above
    const tailW = Math.round(W * 0.035); // the tail sticks out at a bottom corner
    const tailH = Math.round(W * 0.045);
    const ext = 6; // room around it to read the wallpaper colour for the soft rim
    const wx0 = Math.max(0, L - tailW - ext);
    const wx1 = Math.min(W - 1, R + tailW + ext);
    const wy0 = Math.max(0, T - m - ext);
    const wy1 = Math.min(H - 1, B + m + ext);
    const ww = wx1 - wx0 + 1;
    const wh = wy1 - wy0 + 1;
    const at = (x: number, y: number) => (y - wy0) * ww + (x - wx0);
    // The tail is on the bubble's screen side: the side with the narrow margin. When the margins can't
    // tell (a tightly cropped screenshot), it's the bottom corner that isn't rounded.
    const corner = (xa: number, xb: number) => {
      let c = 0;
      for (let y = B - 5; y <= B; y++) for (let x = xa; x <= xb; x++) if (isC(x, y)) c++;
      return c / 36;
    };
    const gap = L - (W - 1 - R);
    const byMargin = Math.abs(gap) > W * 0.05;
    const cl = corner(L, L + 5);
    const cr = corner(R - 5, R);
    const tailL = byMargin ? gap < 0 : cl > 0.5 && cl >= cr;
    const tailR = byMargin ? gap > 0 : cr > 0.5 && cr > cl;
    // The bubble's rectangle with its rounded corners, plus the tail's corner. The radius is read off the
    // corners themselves: along the diagonal, a corner of radius r starts r·(1 − 1/√2) in. A pale wallpaper
    // that touches a corner only makes it look smaller, so the largest corner wins.
    const diag = (x: number, y: number, dx: number, dy: number) => {
      for (let t = 0; t < W * 0.05; t++) if (isC(x + dx * t, y + dy * t) && isC(x + dx * (t + 1), y + dy * (t + 1))) return t;
      return 0;
    };
    const corners = [diag(L, T, 1, 1), diag(R, T, -1, 1), ...(tailL ? [] : [diag(L, B, 1, -1)]), ...(tailR ? [] : [diag(R, B, -1, -1)])];
    const rad = Math.min(Math.round(W * 0.1), Math.max(Math.round(W * 0.012), Math.round(Math.max(...corners) / (1 - Math.SQRT1_2)) - 1));
    const inRounded = (x: number, y: number) => {
      if (x < L - m || x > R + m || y < T - m || y > B + m) return false;
      const cx = x < L + rad ? L + rad : x > R - rad ? R - rad : x;
      const cy = y < T + rad ? T + rad : y > B - rad ? B - rad : y;
      if (cy !== y && ((tailL && cx !== x && x < cx && y > cy) || (tailR && cx !== x && x > cx && y > cy))) return true; // the tail's corner is square
      return (x - cx) ** 2 + (y - cy) ** 2 <= (rad + m) ** 2;
    };
    const inTail = (x: number, y: number) =>
      y >= B - tailH && y <= B + m && ((tailL && x >= L - tailW && x <= L + rad) || (tailR && x >= R - rad && x <= R + tailW));
    const allowed = (x: number, y: number) => inRounded(x, y) || inTail(x, y);

    // bubble colour connected to the bubble's middle
    const bubble = new Uint8Array(ww * wh);
    const queue = new Int32Array(ww * wh);
    let qh = 0;
    let qt = 0;
    const ix0 = L + Math.round((R - L) * 0.1);
    const ix1 = R - Math.round((R - L) * 0.1);
    const iy0 = T + Math.round((B - T) * 0.1);
    const iy1 = B - Math.round((B - T) * 0.1);
    for (let y = iy0; y <= iy1; y++)
      for (let x = ix0; x <= ix1; x++)
        if (isC(x, y)) {
          bubble[at(x, y)] = 1;
          queue[qt++] = at(x, y);
        }
    const N4 = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    while (qh < qt) {
      const p = queue[qh++];
      const x = (p % ww) + wx0;
      const y = ((p / ww) | 0) + wy0;
      for (const [dx, dy] of N4) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < wx0 || nx > wx1 || ny < wy0 || ny > wy1) continue;
        const q = at(nx, ny);
        if (bubble[q] || !allowed(nx, ny) || !isC(nx, ny)) continue;
        bubble[q] = 1;
        queue[qt++] = q;
      }
    }

    // the wallpaper: everything reachable from the edge of the work area without crossing the bubble
    const outside = new Uint8Array(ww * wh);
    qh = qt = 0;
    const push = (x: number, y: number) => {
      const q = at(x, y);
      if (!outside[q] && !bubble[q]) {
        outside[q] = 1;
        queue[qt++] = q;
      }
    };
    for (let x = wx0; x <= wx1; x++) push(x, wy0), push(x, wy1);
    for (let y = wy0; y <= wy1; y++) push(wx0, y), push(wx1, y);
    while (qh < qt) {
      const p = queue[qh++];
      const x = (p % ww) + wx0;
      const y = ((p / ww) | 0) + wy0;
      for (const [dx, dy] of N4) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= wx0 && nx <= wx1 && ny >= wy0 && ny <= wy1) push(nx, ny);
      }
    }

    // inside: solid. The wallpaper's first two pixels around it: the anti-aliased rim, partly transparent.
    const near = (x: number, y: number, r: number) => {
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= wx0 && nx <= wx1 && ny >= wy0 && ny <= wy1 && !outside[at(nx, ny)]) return true;
        }
      return false;
    };
    for (let y = wy0; y <= wy1; y++)
      for (let x = wx0; x <= wx1; x++) {
        const g = y * W + x;
        if (!outside[at(x, y)]) {
          alpha[g] = 255;
          rgb.copy(colour, 3 * g, 3 * g, 3 * g + 3);
          continue;
        }
        if (!near(x, y, 2)) continue;
        // the wallpaper colour here: the plain wallpaper pixels around this one
        const wp = [0, 0, 0];
        let n = 0;
        for (let dy = -3; dy <= 3; dy++)
          for (let dx = -3; dx <= 3; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < wx0 || nx > wx1 || ny < wy0 || ny > wy1 || near(nx, ny, 2)) continue;
            const j = 3 * (ny * W + nx);
            wp[0] += rgb[j];
            wp[1] += rgb[j + 1];
            wp[2] += rgb[j + 2];
            n++;
          }
        if (!n) continue;
        const v = [C[0] - wp[0] / n, C[1] - wp[1] / n, C[2] - wp[2] / n];
        const vv = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
        if (vv < 400) continue; // bubble and wallpaper too alike to tell
        const p = [rgb[3 * g] - wp[0] / n, rgb[3 * g + 1] - wp[1] / n, rgb[3 * g + 2] - wp[2] / n];
        const a = Math.max(0, Math.min(1, (p[0] * v[0] + p[1] * v[1] + p[2] * v[2]) / vv));
        const a8 = Math.round(a * 255);
        if (a8 > alpha[g]) {
          alpha[g] = a8;
          colour[3 * g] = Math.round(C[0]);
          colour[3 * g + 1] = Math.round(C[1]);
          colour[3 * g + 2] = Math.round(C[2]);
        }
      }
  }

  let x0 = W;
  let y0 = H;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (alpha[y * W + x]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return null;
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const g = (y + y0) * W + (x + x0);
      const o = 4 * (y * w + x);
      out[o] = colour[3 * g];
      out[o + 1] = colour[3 * g + 1];
      out[o + 2] = colour[3 * g + 2];
      out[o + 3] = alpha[g];
    }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}
