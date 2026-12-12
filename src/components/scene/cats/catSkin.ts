// Turns the one cat model (public/models/cat.glb, a calico) into each of the four cats: repaints its textures with that
// cat's coat and reshapes its body for that cat's build.
//
// Repainting works in 3D: every texel of a texture is traced back (through the mesh's UVs) to the point on the cat it
// covers, the coat pattern is evaluated there (stripes around the body, rings on legs and tail, an "M" on the forehead),
// and the original texture's fine fur detail is laid over the new colour.
import { BufferGeometry, CanvasTexture, SRGBColorSpace } from 'three';
import type { CatCoat } from './catWorld';

type V3 = [number, number, number];
export type Part = 'torso' | 'head' | 'leg' | 'tail';

/** Which body part a bone belongs to. */
export function partOf(bone: string): Part {
  if (/Tail/.test(bone)) return 'tail';
  if (/Head|Mouth|Neck/.test(bone)) return 'head';
  if (/Shoulder|Arm|Paw|Thigh|Leg/.test(bone)) return 'leg';
  return 'torso';
}

// ---------- maths ----------
const hex = (c: string): V3 => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (e0: number, e1: number, x: number) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

/** Distance along the tail from its root, for tail rings (the model's tail hangs: root high at the back, tip low). */
const TAIL_PTS: V3[] = [[0, 0.263, -0.17], [0, 0.221, -0.204], [0, 0.109, -0.241], [0, 0.0, -0.3]];
function tailT(p: V3) {
  let best = Infinity, at = 0, acc = 0;
  for (let i = 0; i < TAIL_PTS.length - 1; i++) {
    const a = TAIL_PTS[i], b = TAIL_PTS[i + 1];
    const ab: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...ab);
    const t = clamp01(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / (L * L));
    const d = Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t, p[2] - a[2] - ab[2] * t);
    if (d < best) { best = d; at = acc + t * L; }
    acc += L;
  }
  return at;
}

const WHITE: V3 = [234, 230, 222];

/** The coat's colour at a point of the cat (rest pose, metres; nose towards +z) with surface normal n. */
export function coatColor(c: CatCoat, p: V3, n: V3, part: Part): V3 {
  const base = hex(c.base), dark = hex(c.stripe), belly = hex(c.belly);
  const [x, y, z] = p;
  const strength = c.pattern === 'mackerel' ? 0.9 : c.pattern === 'spotted' ? 1 : c.pattern === 'ginger' ? 0.5 : 0; // the grey one has no stripes at all
  const wob = noise3(x * 30, y * 30, z * 30) - 0.5;
  let under = 0, k = 0;

  if (part === 'torso') {
    under = smooth(-0.05, -0.8, n[1]);
    // stripes run down the flanks, spaced ~5 cm; they lean back a little as they go down
    const band = Math.sin((z / 0.05 + (0.26 - y) * 4 + wob * 0.9) * Math.PI * 2);
    k = smooth(0.1, 0.5, band);
    if (c.pattern === 'spotted') k *= smooth(0.35, 0.5, noise3(x * 45, y * 45, z * 45)) * 0.6 + 0.4 * smooth(0.6, 0.9, band);
    // dark line down the spine
    if (Math.abs(x) < 0.012 + wob * 0.008 && n[1] > 0.55 && c.pattern !== 'solid') k = Math.max(k, 0.9);
    k *= 1 - under;
  } else if (part === 'leg') {
    under = 0.25 + 0.5 * smooth(0.14, 0.03, y);
    const band = Math.sin((y / 0.034 + wob * 0.6) * Math.PI * 2);
    k = smooth(0.25, 0.6, band) * smooth(0.02, 0.06, y) * 0.85;
  } else if (part === 'tail') {
    const t = tailT(p);
    const band = Math.sin((t / 0.042 + wob * 0.3) * Math.PI * 2);
    k = smooth(0.1, 0.5, band);
    if (t > 0.3) k = Math.max(k, 0.95); // dark tip
    under = 0.15;
  } else {
    // head. Landmarks (from the model): nose (0, 0.303, 0.341), eyes (±0.037, 0.328, 0.295), forehead (0, 0.361, 0.30),
    // ears 0.37-0.39 high. The head sits 8 mm off-centre, hence hx.
    const hx = x + 0.008, front = n[2] > 0.1 && z > 0.27;
    under = (front ? smooth(0.318, 0.298, y) : 0) + smooth(-0.1, -0.7, n[1]) * 0.7;
    if (front && y > 0.338 && y < 0.372 && Math.abs(hx) < 0.03) {
      // the tabby "M": vertical bars on the forehead
      k = smooth(0.3, 0.7, Math.cos((hx / 0.0095) * Math.PI * 2)) * smooth(0.336, 0.345, y);
    } else if (Math.abs(hx) > 0.036 && y > 0.312 && y < 0.334 && z > 0.24) {
      // lines running back from the outer corner of each eye
      k = smooth(0.35, 0.75, Math.cos(((y - 0.318) / 0.01) * Math.PI * 2)) * 0.85;
    } else if (!front && y > 0.33 && y < 0.37) {
      k = smooth(0.3, 0.7, Math.cos((hx / 0.012) * Math.PI * 2)); // stripes down the back of the head
    }
  }

  let col = mix(base, belly, under * 0.9);
  // mottling, so no area is flat
  col = col.map((v) => v * (0.92 + 0.16 * noise3(x * 12, y * 12, z * 12))) as V3;
  col = mix(col, dark, clamp01(k * strength));

  // white markings
  if (c.bib && (part === 'torso' || part === 'head')) {
    // soft-edged white: a big bib down the chest for the white-faced cat, only a small chest spot for the grey
    const big = c.whiteMuzzle, e = wob * 0.012, ax = Math.abs(x);
    const m = big
      ? smooth(0.05, 0.11, z + e) * smooth(0.058, 0.036, ax + e) * smooth(0.3, 0.25, y + e) * smooth(-0.35, 0.05, n[2])
      : smooth(0.13, 0.17, z + e) * smooth(0.028, 0.014, ax + e) * smooth(0.215, 0.19, y + e) * smooth(0.095, 0.12, y) * smooth(-0.1, 0.2, n[2]);
    col = mix(col, WHITE, m * 0.95);
    if (big && part === 'torso') col = mix(col, WHITE, under * 0.75);
  }
  if (c.whiteMuzzle && part === 'head' && z > 0.28 && n[2] > 0) col = mix(col, WHITE, smooth(0.322, 0.305, y) * smooth(0, 0.3, n[2]));
  if (c.whiteMuzzle && part === 'leg' && y < 0.045) col = mix(col, WHITE, 0.9); // white socks
  return col;
}

/** Texture regions to leave as painted (eyes, mouth, teeth, nose, paw pads), as [u0, v0, u1, v1] in 0..1. */
export const KEEP: Record<string, [number, number, number, number][]> = {
  body: [[0.0, 0.31, 0.19, 0.5], [0.89, 0.27, 0.985, 0.46], [0.5, 0.7, 0.6, 0.8], [0.05, 0.74, 0.12, 0.82]],
  head: [[0.42, 0.66, 0.56, 0.75], [0.74, 0.07, 1, 0.42]],
  fur: [],
};
/** The eyeball, whose iris takes the cat's eye colour. */
const EYE: [number, number, number, number] = [0.0, 0.31, 0.19, 0.5];

interface BakeInput {
  image: CanvasImageSource & { width: number; height: number };
  geo: BufferGeometry;
  /** Bone name for each skin joint index. */
  jointNames: string[];
  coat: CatCoat;
  kind: 'body' | 'head' | 'fur';
}

/** Repaints one of the model's textures for a coat. */
export function bakeCoat({ image, geo, jointNames, coat, kind }: BakeInput): CanvasTexture {
  const W = image.width, H = image.height;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, 0, 0);
  const img = g.getImageData(0, 0, W, H), d = img.data;

  // 1. trace texels back to the surface
  const pos = new Float32Array(W * H * 3), nor = new Float32Array(W * H * 3), part = new Int8Array(W * H).fill(-1);
  const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv;
  const J = geo.attributes.skinIndex, Wt = geo.attributes.skinWeight;
  const idx = geo.index;
  const PARTS: Part[] = ['torso', 'head', 'leg', 'tail'];
  const vPart = (v: number) => {
    let best = 0, bw = -1;
    for (let k = 0; k < 4; k++) { const w = Wt.getComponent(v, k); if (w > bw) { bw = w; best = J.getComponent(v, k); } }
    return PARTS.indexOf(partOf(jointNames[best] ?? ''));
  };
  const triCount = (idx ? idx.count : P.count) / 3;
  for (let t = 0; t < triCount; t++) {
    const vs = [0, 1, 2].map((k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k));
    const uv = vs.map((v) => [UV.getX(v) * W, UV.getY(v) * H]);
    const pt = vPart(vs[0]);
    const minX = Math.max(0, Math.floor(Math.min(uv[0][0], uv[1][0], uv[2][0]))), maxX = Math.min(W - 1, Math.ceil(Math.max(uv[0][0], uv[1][0], uv[2][0])));
    const minY = Math.max(0, Math.floor(Math.min(uv[0][1], uv[1][1], uv[2][1]))), maxY = Math.min(H - 1, Math.ceil(Math.max(uv[0][1], uv[1][1], uv[2][1])));
    const [[x0, y0], [x1, y1], [x2, y2]] = uv;
    const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
    if (Math.abs(den) < 1e-9) continue;
    for (let py = minY; py <= maxY; py++) for (let px = minX; px <= maxX; px++) {
      const cx = px + 0.5, cy = py + 0.5;
      const a = ((y1 - y2) * (cx - x2) + (x2 - x1) * (cy - y2)) / den;
      const b = ((y2 - y0) * (cx - x2) + (x0 - x2) * (cy - y2)) / den;
      const c = 1 - a - b;
      if (a < -0.02 || b < -0.02 || c < -0.02) continue;
      const i = py * W + px;
      for (let k = 0; k < 3; k++) {
        pos[i * 3 + k] = a * P.getComponent(vs[0], k) + b * P.getComponent(vs[1], k) + c * P.getComponent(vs[2], k);
        nor[i * 3 + k] = a * N.getComponent(vs[0], k) + b * N.getComponent(vs[1], k) + c * N.getComponent(vs[2], k);
      }
      part[i] = pt;
    }
  }
  // grow the painted islands a few texels so seams don't show the old colours
  for (let pass = 0; pass < 4; pass++) {
    const next = part.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (part[i] >= 0) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (part[j] < 0) continue;
        next[i] = part[j];
        for (let k = 0; k < 3; k++) { pos[i * 3 + k] = pos[j * 3 + k]; nor[i * 3 + k] = nor[j * 3 + k]; }
        break;
      }
    }
    part.set(next);
  }

  // 2. fine fur detail: brightness relative to a blurred copy (removes the calico patches, keeps the strands)
  const lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) lum[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2] + 1;
  const r = Math.max(2, Math.round(W / 160)); // small: strand-sized detail only, so the old patches don't ghost through
  const blur = boxBlur(boxBlur(lum, W, H, r), W, H, r);
  const detailAmt = coat.pattern === 'solid' ? 0.5 : 0.8;

  // 3. paint
  const keep = KEEP[kind].map(([u0, v0, u1, v1]) => [u0 * W, v0 * H, u1 * W, v1 * H]);
  const eye = kind === 'body' ? [EYE[0] * W, EYE[1] * H, EYE[2] * W, EYE[3] * H] : null;
  const eyeCol = hex(coat.eyes);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 4;
    if (eye && x >= eye[0] && x < eye[2] && y >= eye[1] && y < eye[3]) {
      // iris: re-tint the yellow ring to this cat's eye colour, leave pupil and white highlights
      const r = d[o], gg = d[o + 1], b = d[o + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      const sat = mx ? (mx - mn) / mx : 0;
      if (sat > 0.35) { const l = (0.3 * r + 0.59 * gg + 0.11 * b) / 150; d[o] = eyeCol[0] * l; d[o + 1] = eyeCol[1] * l; d[o + 2] = eyeCol[2] * l; }
      continue;
    }
    if (keep.some(([a, b, c, e]) => x >= a && x < c && y >= b && y < e)) continue;
    if (part[i] < 0) continue;
    const p: V3 = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    const nl = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1;
    const n: V3 = [nor[i * 3] / nl, nor[i * 3 + 1] / nl, nor[i * 3 + 2] / nl];
    // inner ears stay pink-white
    if (PARTS[part[i]] === 'head' && p[1] > 0.368 && n[2] > 0.2 && Math.abs(p[0] + 0.008) > 0.022) continue;
    const col = coatColor(coat, p, n, PARTS[part[i]]);
    const detail = 1 + (Math.min(1.35, Math.max(0.7, lum[i] / blur[i])) - 1) * detailAmt;
    d[o] = Math.min(255, col[0] * detail); d[o + 1] = Math.min(255, col[1] * detail); d[o + 2] = Math.min(255, col[2] * detail);
  }
  g.putImageData(img, 0, 0);
  const tex = new CanvasTexture(canvas);
  tex.flipY = false; // glTF texture convention
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function boxBlur(src: Float32Array, W: number, H: number, r: number) {
  const tmp = new Float32Array(W * H), out = new Float32Array(W * H), n = 2 * r + 1;
  for (let y = 0; y < H; y++) {
    let s = 0;
    for (let x = -r; x <= r; x++) s += src[y * W + Math.min(W - 1, Math.max(0, x))];
    for (let x = 0; x < W; x++) {
      tmp[y * W + x] = s / n;
      s += src[y * W + Math.min(W - 1, x + r + 1)] - src[y * W + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < W; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += tmp[Math.min(H - 1, Math.max(0, y)) * W + x];
    for (let y = 0; y < H; y++) {
      out[y * W + x] = s / n;
      s += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x];
    }
  }
  return out;
}

/**
 * Reshapes the body for a build: girth > 1 widens the barrel and lets the belly hang; < 1 slims it. Only the torso
 * moves (weighted by how much each vertex follows the spine bones), so legs, head and tail keep their shape.
 */
export function reshape(geo: BufferGeometry, jointNames: string[], girth: number) {
  if (Math.abs(girth - 1) < 1e-3) return geo;
  const P = geo.attributes.position, J = geo.attributes.skinIndex, Wt = geo.attributes.skinWeight;
  const g = girth - 1;
  for (let v = 0; v < P.count; v++) {
    let w = 0;
    for (let k = 0; k < 4; k++) {
      const name = jointNames[J.getComponent(v, k)] ?? '';
      const f = /Butt|Back/.test(name) ? 1 : /Thigh|Shoulder/.test(name) ? 0.45 : /Neck/.test(name) ? 0.3 : 0;
      w += f * Wt.getComponent(v, k);
    }
    if (w <= 0) continue;
    const x = P.getX(v), y = P.getY(v), z = P.getZ(v);
    // the spine's height along the body, and where the belly is deepest
    const spineY = 0.2 + 0.03 * smooth(-0.15, 0.2, z);
    const belly = Math.exp(-(((z - 0.0) / 0.13) ** 2));
    const dy = y - spineY;
    const nx = x * (1 + g * w * (0.55 + 0.45 * belly));
    const ny = spineY + dy * (dy < 0 ? 1 + g * w * (0.35 + 0.9 * belly) : 1 + g * w * 0.18);
    P.setXYZ(v, nx, ny, z);
  }
  P.needsUpdate = true; // normals are kept: recomputing them would split along UV seams
  geo.computeBoundingSphere();
  return geo;
}
