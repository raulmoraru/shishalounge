// The cats' world: who they are, where they can walk, and what they decide to do. Plain TypeScript (no React/three),
// so the walking graph can be checked against the furniture outside the scene.

export interface CatCoat {
  id: string;
  /** Base fur, darker stripe/spot colour, lighter belly. */
  base: string; stripe: string; belly: string;
  /** 'solid' (no stripes), 'mackerel' (stripes), 'spotted' (broken stripes), 'ginger' (soft orange bands). */
  pattern: 'solid' | 'mackerel' | 'spotted' | 'ginger';
  eyes: string;
  /** White chest patch / bib, and white muzzle. */
  bib: boolean; whiteMuzzle: boolean;
  /** Overall size. */
  scale: number;
  /** Build: 1 is an average cat; above 1 is a wider body and a hanging belly. */
  girth: number;
}

/** The four cats, from the photos. */
export const CATS: CatCoat[] = [
  // small and slim
  { id: 'grey', base: '#4b4d55', stripe: '#3c3e46', belly: '#575962', pattern: 'solid', eyes: '#b9c96a', bib: true, whiteMuzzle: false, scale: 0.86, girth: 0.82 },
  // big and fat
  { id: 'ginger', base: '#d4893f', stripe: '#b3672a', belly: '#e9b277', pattern: 'ginger', eyes: '#c8b85a', bib: false, whiteMuzzle: false, scale: 1.06, girth: 1.4 },
  { id: 'tabby', base: '#8b7b66', stripe: '#3a3028', belly: '#bcae97', pattern: 'mackerel', eyes: '#a8b860', bib: false, whiteMuzzle: false, scale: 1, girth: 1.02 },
  // the dark tiger: very fat
  { id: 'spotted', base: '#6f6454', stripe: '#2a241d', belly: '#a89a86', pattern: 'spotted', eyes: '#d0a648', bib: true, whiteMuzzle: true, scale: 1.07, girth: 1.9 },
];

export type V2 = [number, number];

/** Floor footprints the cats walk around (x/z boxes, metres), from RoomEnvironment and PcSetup, with a little margin. */
export const OBSTACLES: { name: string; min: V2; max: V2 }[] = [
  { name: 'couch + legs', min: [-1.4, -0.6], max: [1.4, 0.6] },
  { name: 'avatar feet', min: [-0.65, 0.55], max: [0.65, 1.0] },
  { name: 'coffee table', min: [-0.1, 0.9], max: [1.3, 1.8] },
  { name: 'shisha table', min: [-1.62, 0.33], max: [-0.88, 1.07] },
  { name: 'desk', min: [1.65, -1.3], max: [3.95, -0.3] },
  { name: 'chair', min: [2.0, 0.15], max: [2.72, 0.88] },
  { name: 'camera shelf', min: [-2.75, -1.3], max: [-1.65, -0.75] },
  { name: 'plant left', min: [-4.05, 2.05], max: [-3.38, 2.75] },
  // the motorcycle's floor mat (MotoCorner MOTO_BAY), kept clear for the bike
  { name: 'moto bay', min: [-4.15, -0.85], max: [-2.8, 1.95] },
  { name: 'plant right', min: [3.6, 0.4], max: [4.2, 1.1] },
  { name: 'cat tree', min: [1.44, -0.12], max: [2.0, 0.46] },
];

/** Walkable waypoints; cats travel along the edges between them. */
export const NODES: Record<string, V2> = {
  L1: [-2.2, 0.15], L2: [-2.2, 1.5], L3: [-2.4, 2.7],
  C1: [-0.7, 1.45], C2: [-0.45, 2.3], C3: [0.6, 2.25], C4: [0.6, 3.2],
  R1: [1.65, 2.15], R2: [1.75, 1.25], R3: [1.62, 0.78], R4: [3.1, 1.6], R5: [2.7, 2.8],
  /** Beside the couch's left arm and in front of its right seat: launch spots for the couch perches. */
  CL: [-1.6, -0.1], CF: [1.0, 0.74],
};
export const EDGES: [string, string][] = [
  ['L1', 'L2'], ['L2', 'L3'], ['L2', 'C1'], ['L3', 'C2'], ['C1', 'C2'], ['C2', 'C3'], ['C3', 'C4'], ['C3', 'R1'],
  ['C4', 'R5'], ['R1', 'R2'], ['R2', 'R3'], ['R2', 'R4'], ['R4', 'R5'], ['R1', 'R5'], ['L3', 'C4'],
  ['CL', 'L1'], ['CL', 'L2'], ['CF', 'R3'],
];

/** Spots up off the floor, reached by jumping from a floor node. */
export const PERCHES: Record<string, { pos: [number, number, number]; from: string; yaw: number; via?: string }> = {
  treeMid: { pos: [1.6, 0.47, 0.24], from: 'R3', yaw: Math.PI },
  treeTop: { pos: [1.8, 0.93, 0.1], from: 'R3', yaw: Math.PI - 0.5, via: 'treeMid' },
  // the couch (seat top 0.42, arm top 0.67, back ridge ~1.1); the avatar sits in the middle
  seatR: { pos: [0.8, 0.42, 0.16], from: 'CF', yaw: -0.25 },
  armL: { pos: [-1.2, 0.69, 0.12], from: 'CL', yaw: 0.15 },
  backL: { pos: [-0.72, 1.1, -0.56], from: 'CL', yaw: Math.PI / 2, via: 'armL' },
};
/** Where the cat tree stands (CatTree renders at this spot). */
export const TREE_POS: [number, number, number] = [1.72, 0, 0.17];

/** Open floor in front of the coffee table where the yarn ball rolls around. */
export const TOY_AREA = { min: [-0.25, 1.95] as V2, max: [1.45, 2.75] as V2 };
export const TOY_NODE = 'C3';

// ---------- geometry helpers ----------
const dist = (a: V2, b: V2) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Does the segment a-b cross any obstacle box? (sampled every 2 cm) */
export function segmentBlocked(a: V2, b: V2): string | null {
  const n = Math.ceil(dist(a, b) / 0.02);
  for (let i = 0; i <= n; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n;
    for (const o of OBSTACLES) if (x > o.min[0] && x < o.max[0] && z > o.min[1] && z < o.max[1]) return o.name;
  }
  return null;
}

const ADJ: Record<string, string[]> = {};
for (const [a, b] of EDGES) { (ADJ[a] ??= []).push(b); (ADJ[b] ??= []).push(a); }

/** Shortest hop path between two nodes (BFS; edges are similar lengths). */
export function route(from: string, to: string): string[] {
  const prev: Record<string, string | null> = { [from]: null };
  const q = [from];
  while (q.length) {
    const n = q.shift()!;
    if (n === to) break;
    for (const m of ADJ[n] ?? []) if (!(m in prev)) { prev[m] = n; q.push(m); }
  }
  if (!(to in prev)) return [from];
  const out: string[] = [];
  for (let n: string | null = to; n; n = prev[n]) out.unshift(n);
  return out;
}

export function nearestNode(p: V2): string {
  let best = 'C3', d = Infinity;
  for (const [k, v] of Object.entries(NODES)) { const dd = dist(p, v); if (dd < d && !segmentBlocked(p, v)) { d = dd; best = k; } }
  return best;
}

// ---------- behaviour ----------
export type Mode = 'walk' | 'sit' | 'groom' | 'loaf' | 'stretch' | 'crouch' | 'pounce' | 'jump' | 'meow';
export type Pose = 'stand' | 'sit' | 'loaf' | 'crouch';

/** Shared state between the cats (who's where, the toy). */
export interface World {
  cats: CatBrain[];
  toy: { pos: V2; vel: V2; owner: CatBrain | null };
  perchTaken: Record<string, CatBrain | null>;
  rand: () => number;
}

type Step = { kind: 'go'; to: V2; run?: boolean } | { kind: 'jump'; to: [number, number, number]; yaw?: number; perch?: string } | { kind: 'do'; mode: Mode; secs: number; pose: Pose };

/**
 * One cat's mind. Each frame update() advances it; the renderer reads x/y/z/yaw/pose/mode/speed/gait to pose the body.
 * Plans are short queues of steps: walk a path, jump onto a perch, then sit / groom / loaf for a while.
 */
export class CatBrain {
  x: number; z: number; y = 0; yaw: number;
  pose: Pose = 'stand'; mode: Mode = 'sit';
  speed = 0; gait = 0; timer = 0;
  /** Perch the cat is sitting on, and the one it has claimed on its way up. */
  perch: string | null = null;
  private reserved: string | null = null;
  /** 0..1 arc progress while jumping. */
  jumpT = 0;
  private jumpFrom: [number, number, number] = [0, 0, 0];
  private plan: Step[] = [];
  private playRounds = 0;
  /** Set by a click: stop and meow at the viewer. */
  meowUntil = 0;

  constructor(public coat: CatCoat, start: { node?: string; perch?: string; mode: Mode; pose: Pose; secs: number; yaw: number }, private w: World) {
    if (start.perch) {
      const p = PERCHES[start.perch];
      [this.x, this.y, this.z] = p.pos; this.perch = start.perch; w.perchTaken[start.perch] = this;
    } else {
      [this.x, this.z] = NODES[start.node ?? 'C3'];
    }
    this.yaw = start.yaw;
    this.plan = [{ kind: 'do', mode: start.mode, secs: start.secs, pose: start.pose }];
  }

  get pos(): V2 { return [this.x, this.z]; }

  /** A click: sit up, look at the viewer, meow. */
  poke(now: number) {
    if (this.mode === 'jump') return;
    this.release();
    this.meowUntil = now + 1.6;
    this.plan = [{ kind: 'do', mode: 'meow', secs: 1.6, pose: 'sit' }, { kind: 'do', mode: 'sit', secs: 2 + this.w.rand() * 2, pose: 'sit' }];
    this.timer = 0;
    this.advance();
  }

  /** Drop any toy / perch claim it hasn't acted on yet. */
  private release() {
    if (this.w.toy.owner === this) this.w.toy.owner = null;
    this.pendingRound = false;
    if (this.reserved && this.reserved !== this.perch) this.w.perchTaken[this.reserved] = null;
    this.reserved = null;
  }

  update(dt: number) {
    const step = this.plan[0];
    if (!step) {
      if (this.pendingRound) { this.mode = 'crouch'; this.pose = 'crouch'; this.speed = 0; return; } // watching the ball roll
      this.decide();
      return;
    }
    if (step.kind === 'do') {
      this.speed = 0;
      this.timer -= dt;
      if (step.mode === 'pounce') {
        // spring onto the ball
        const [bx, bz] = this.w.toy.pos;
        const dx = bx - this.x, dz = bz - this.z, d = Math.hypot(dx, dz);
        if (d > 0.09) { const m = Math.min(d - 0.09, dt * 1.6); this.x += (dx / d) * m; this.z += (dz / d) * m; }
        this.yaw = Math.atan2(dx, dz);
        this.y = Math.sin(Math.PI * Math.min(1, 1 - this.timer / step.secs)) * 0.09;
      }
      if (step.mode === 'crouch' && this.w.toy.owner === this && !this.perch) {
        const [bx, bz] = this.w.toy.pos; this.yaw = Math.atan2(bx - this.x, bz - this.z); // eyes on the prey
      }
      if (this.timer <= 0) {
        if (step.mode === 'pounce') { this.y = 0; this.pounceLanded(); }
        this.plan.shift(); this.advance();
      }
      return;
    }
    if (step.kind === 'go') {
      const [tx, tz] = step.to;
      const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
      const target = step.run ? 1.1 : 0.32;
      this.speed += (target - this.speed) * Math.min(1, dt * 4);
      const want = Math.atan2(dx, dz);
      let dy = want - this.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      this.yaw += dy * Math.min(1, dt * (step.run ? 9 : 5));
      // walk forward along the heading; slow down while turning sharply so corners stay on the path
      const v = this.speed * Math.max(0.04, Math.cos(dy)) ** 2;
      const move = Math.min(d, v * dt);
      this.x += Math.sin(this.yaw) * move; this.z += Math.cos(this.yaw) * move;
      this.gait += move * (step.run ? 13 : 24); // radians of stride per metre
      if (d < 0.04) { this.x = tx; this.z = tz; this.plan.shift(); this.advance(); }
      return;
    }
    // jump: crouch is a separate 'do' step before it; here an arc over 0.55 s
    this.jumpT = Math.min(1, this.jumpT + dt / 0.55);
    const t = this.jumpT, [fx, fy, fz] = this.jumpFrom, [tx, ty, tz] = step.to;
    this.x = fx + (tx - fx) * t; this.z = fz + (tz - fz) * t;
    this.y = fy + (ty - fy) * t + Math.sin(Math.PI * t) * (0.18 + Math.max(0, ty - fy) * 0.35);
    if (t >= 1) {
      this.y = ty;
      if (step.yaw !== undefined) this.yaw = step.yaw;
      this.perch = step.perch ?? (ty > 0.01 ? this.perch : null);
      this.plan.shift(); this.advance();
    }
  }

  /** Start the next queued step. */
  private advance() {
    const s = this.plan[0];
    if (!s) { this.decide(); return; }
    if (s.kind === 'do') { this.mode = s.mode; this.pose = s.pose; this.timer = s.secs; this.speed = 0; }
    else if (s.kind === 'go') { this.mode = 'walk'; this.pose = 'stand'; }
    else {
      this.mode = 'jump'; this.pose = 'stand'; this.jumpT = 0; this.jumpFrom = [this.x, this.y, this.z];
      this.yaw = Math.atan2(s.to[0] - this.x, s.to[2] - this.z);
    }
  }

  private walkTo(node: string, run = false): Step[] {
    const path = route(nearestNode(this.pos), node);
    return path.map((n) => ({ kind: 'go' as const, to: NODES[n], run }));
  }

  private leavePerch(): Step[] {
    if (!this.perch) return [];
    const p = PERCHES[this.perch];
    const steps: Step[] = [];
    if (p.via) steps.push({ kind: 'do', mode: 'crouch', secs: 0.35, pose: 'crouch' }, { kind: 'jump', to: PERCHES[p.via].pos });
    steps.push({ kind: 'do', mode: 'crouch', secs: 0.35, pose: 'crouch' }, { kind: 'jump', to: [NODES[p.from][0], 0, NODES[p.from][1]] });
    this.w.perchTaken[this.perch] = null;
    this.reserved = null;
    return steps;
  }

  /** Pick what to do next. */
  private decide() {
    const r = this.w.rand(), w = this.w;
    const rest = (mode: Mode, pose: Pose, min: number, max: number): Step => ({ kind: 'do', mode, secs: min + w.rand() * (max - min), pose });

    // up on the tree: mostly stay and nap, sometimes come down
    if (this.perch) {
      if (r < 0.5) { const l = w.rand() < 0.55; this.plan = [rest(l ? 'loaf' : 'sit', l ? 'loaf' : 'sit', 8, 18)]; }
      else if (r < 0.75) { this.plan = [rest('groom', 'sit', 3, 6)]; }
      else this.plan = [...this.leavePerch(), rest('stretch', 'stand', 1.2, 1.6)];
      this.advance();
      return;
    }

    const free = (k: string) => !w.perchTaken[k] && (!PERCHES[k].via || !w.perchTaken[PERCHES[k].via!]);
    const open = Object.keys(PERCHES).filter(free);
    if (r < 0.42 && open.length) {
      // climb somewhere: the couch spots are picked twice as often as the tree (they're in view)
      const weighted = open.flatMap((k) => (k.startsWith('tree') ? [k] : [k, k]));
      const k = weighted[Math.floor(w.rand() * weighted.length)], p = PERCHES[k];
      w.perchTaken[k] = this; this.reserved = k;
      this.plan = [...this.walkTo(p.from), rest('crouch', 'crouch', 0.5, 0.7)];
      if (p.via) this.plan.push({ kind: 'jump', to: PERCHES[p.via].pos, perch: p.via }, rest('crouch', 'crouch', 0.3, 0.4));
      this.plan.push({ kind: 'jump', to: p.pos, yaw: p.yaw, perch: k }, w.rand() < 0.5 ? rest('loaf', 'loaf', 10, 20) : rest('sit', 'sit', 6, 12));
    } else if (r < 0.54 && !w.toy.owner) {
      // play with the yarn ball: a few rounds of stalk + pounce
      w.toy.owner = this;
      this.playRounds = 2 + Math.floor(w.rand() * 3);
      this.plan = [...this.walkTo(TOY_NODE)];
      this.queueToyRound();
    } else if (r < 0.6) {
      // zoomies: sprint somewhere, sometimes with a friend chasing
      const nodes = Object.keys(NODES);
      const target = nodes[Math.floor(w.rand() * nodes.length)];
      this.plan = [...this.walkTo(target, true), rest('sit', 'sit', 2, 4)];
      const buddy = w.cats.find((c) => c !== this && !c.perch && c.mode !== 'walk' && c.mode !== 'jump' && c.mode !== 'meow' && w.toy.owner !== c);
      if (buddy && w.rand() < 0.6) buddy.chase(target);
    } else if (r < 0.78) {
      const nodes = Object.keys(NODES);
      this.plan = [...this.walkTo(nodes[Math.floor(w.rand() * nodes.length)]), rest(w.rand() < 0.5 ? 'sit' : 'loaf', w.rand() < 0.5 ? 'sit' : 'loaf', 4, 9)];
    } else if (r < 0.87) {
      this.plan = [rest('groom', 'sit', 3, 6)];
    } else if (r < 0.94) {
      this.plan = [rest('stretch', 'stand', 1.4, 1.8), rest('sit', 'sit', 3, 6)];
    } else {
      this.plan = [rest('loaf', 'loaf', 6, 12)];
    }
    this.advance();
  }

  /** Called by a sprinting friend: run after them. */
  chase(node: string) {
    this.release();
    this.plan = [{ kind: 'do', mode: 'crouch', secs: 0.4, pose: 'crouch' }, ...this.walkTo(node, true).map((s) => s), { kind: 'do', mode: 'sit', secs: 2.5, pose: 'sit' }];
    this.advance();
  }

  private queueToyRound() {
    // approach to 18 cm behind the ball (on the side facing the room), wiggle, pounce onto it, then the ball flies off
    const w = this.w;
    const ball = w.toy.pos;
    const ang = w.rand() * Math.PI * 2;
    const from: V2 = clampToy([ball[0] + Math.sin(ang) * 0.22, ball[1] + Math.cos(ang) * 0.22]);
    this.plan.push({ kind: 'go', to: from }, { kind: 'do', mode: 'crouch', secs: 0.8 + w.rand() * 0.6, pose: 'crouch' }, { kind: 'do', mode: 'pounce', secs: 0.35, pose: 'stand' });
  }

  /** Renderer calls this when a pounce lands. */
  pounceLanded() {
    const w = this.w;
    if (w.toy.owner !== this) return;
    // bat the ball onward
    const a = this.yaw + (w.rand() - 0.5) * 1.6;
    w.toy.vel = [Math.sin(a) * (0.7 + w.rand() * 0.5), Math.cos(a) * (0.7 + w.rand() * 0.5)];
    if (--this.playRounds > 0) {
      this.plan.splice(1, 0, { kind: 'do', mode: 'sit', secs: 0.5 + w.rand() * 0.6, pose: 'crouch' });
      // the next round is queued once the ball settles (see Cats: settle hook)
      this.pendingRound = true;
    } else {
      w.toy.owner = null;
      this.plan.splice(1, 0, { kind: 'do', mode: 'sit', secs: 3, pose: 'sit' });
    }
  }
  pendingRound = false;
  /** Ball stopped rolling: go after it again. */
  ballSettled() {
    if (!this.pendingRound) return;
    this.pendingRound = false;
    this.plan = [];
    this.queueToyRound();
    this.advance();
  }
}

export const clampToy = (p: V2): V2 => [
  Math.min(TOY_AREA.max[0], Math.max(TOY_AREA.min[0], p[0])),
  Math.min(TOY_AREA.max[1], Math.max(TOY_AREA.min[1], p[1])),
];

/** Rolls the ball and keeps it in its play area. Returns true on the frame it comes to rest. */
export function stepToy(toy: World['toy'], dt: number): boolean {
  const moving = Math.hypot(toy.vel[0], toy.vel[1]) > 0.02;
  if (!moving) return false;
  let [x, z] = toy.pos;
  x += toy.vel[0] * dt; z += toy.vel[1] * dt;
  if (x < TOY_AREA.min[0] || x > TOY_AREA.max[0]) toy.vel[0] *= -0.6;
  if (z < TOY_AREA.min[1] || z > TOY_AREA.max[1]) toy.vel[1] *= -0.6;
  toy.pos = clampToy([x, z]);
  const f = Math.exp(-2.2 * dt);
  toy.vel = [toy.vel[0] * f, toy.vel[1] * f];
  return Math.hypot(toy.vel[0], toy.vel[1]) <= 0.02;
}
