'use client';
// Raul's Avaturn avatar (public/models/me3d.glb, Mixamo-style rig, no baked animations).
// The GLB is posed in code: a seated pose is computed once from the bind pose, and the right arm
// blends toward a "hose to mouth" pose on 'inhaling'. To use a rigged GLB with real clips instead,
// swap the pose code for useAnimations and map avatarState -> clip names.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useCursor, useGLTF } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  MathUtils, Quaternion, Vector3,
  type Bone, type Group, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial, type Object3D, type PointLight, type SkinnedMesh,
} from 'three';
import { usePortfolioStore, type AvatarState } from '@/store/usePortfolioStore';
import Smoke from './Smoke';
import { HOSE_REST_WORLD, fromCanvas, gripWorld, hold, mouthWorld } from './holdState';
import { avatarProxy } from './occluders';

export const AVATAR_URL = '/models/me3d.glb';
// Hips bone sits at y=0.9 in the GLB; seat cushion top is y=0.4 on the couch.
export const AVATAR_SCALE = 1.25;
// Keeps the hips on the seat after scaling: seat hips y = 0.52 = 0.9*scale + offset.
const SEAT_OFFSET = new Vector3(0, 0.52 - 0.9 * AVATAR_SCALE, -0.02);
const RING: Record<AvatarState, string> = { idle: '#38bdf8', inhaling: '#ffb347', exhaling: '#fbbf77', speaking: '#a855f7', coughing: '#f87171' };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Rotate `bone` so the direction bone -> child points along `dir` (world space). */
function aim(bone: Object3D, child: Object3D, dir: Vector3) {
  bone.updateWorldMatrix(true, false);
  child.updateWorldMatrix(true, false);
  const cur = child.getWorldPosition(new Vector3()).sub(bone.getWorldPosition(new Vector3())).normalize();
  const delta = new Quaternion().setFromUnitVectors(cur, dir.clone().normalize());
  const parentQ = bone.parent!.getWorldQuaternion(new Quaternion()).invert();
  const boneQ = bone.getWorldQuaternion(new Quaternion());
  bone.quaternion.copy(parentQ.multiply(delta.multiply(boneQ)));
  bone.updateMatrixWorld(true);
}

// ---- Seated pose library -------------------------------------------------------------------
// Poses are baked once from the bind pose with contact-aware solving: feet are planted on the rug
// (shin length solved so the sole touches it) and hands are reached onto real surfaces with a
// two-bone IK. Every ~8-11 s the avatar eases into another pose. On top of that, a small state
// machine picks the hose up from the table, brings it to his mouth, and puts it back (runtime IK),
// while the fingers curl around it.
type Dir = [number, number, number];
type Ctx = { up: Record<string, Vector3>; knee: Record<string, Vector3> };
interface Limbs { up: Dir; leg: Dir; foot: Dir; hand: (c: Ctx) => Vector3; pole: Dir }
interface PoseDef { lean: Dir; L: Limbs; R: Limbs; headX: number; headY: number }
const BONES = ['Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm'] as const;
// stagger: torso leads, limbs follow (fraction of the transition each bone waits before starting)
const DELAY: Record<string, number> = { Hips: 0, LeftUpLeg: 0.05, RightUpLeg: 0.1, LeftLeg: 0.12, RightLeg: 0.17, LeftFoot: 0.2, RightFoot: 0.25, LeftArm: 0.1, RightArm: 0.05, LeftForeArm: 0.2, RightForeArm: 0.15 };

/** Top surface of the rug under the couch (see RoomEnvironment); the shoes rest on it. */
export const RUG_TOP = 0.026;
const THIGH_LIFT = 0.11; // wrist height above the thigh centerline when the palm rests on it
const onThigh = (side: 'Left' | 'Right', f: number, dx = 0) => (c: Ctx) => c.up[side].clone().lerp(c.knee[side], f).add(new Vector3(dx, THIGH_LIFT, 0));
const clasped = (dx: number) => (c: Ctx) => c.knee.Left.clone().add(c.knee.Right).multiplyScalar(0.5).add(new Vector3(dx, 0.17, 0.02));
const onBack = (side: 'Left' | 'Right') => () => new Vector3(side === 'Right' ? -0.97 : 0.77, 1.1, -0.4); // arm stretched along the couch back (world)
const lowBetween = (dx: number) => (c: Ctx) => c.knee.Left.clone().add(c.knee.Right).multiplyScalar(0.5).add(new Vector3(dx, 0.02, 0.03)); // forearms on knees, hands hanging between them
const POLE_L: Dir = [1.2, -0.2, -0.3], POLE_R: Dir = [-1.2, -0.2, -0.3]; // elbows out, like a guy who owns the couch

// Wide, grounded, confident seating: knees apart, chest open, no tight-knee / head-tilt poses.
const POSES: PoseDef[] = [
  { // 0: wide-legged lean-back, hands resting on the knees
    lean: [0, 1, -0.36], headX: 0.12, headY: 0,
    L: { up: [0.55, -0.04, 1], leg: [0.12, 0, 1], foot: [0.3, 0, 1], hand: onThigh('Left', 0.82), pole: POLE_L },
    R: { up: [-0.55, -0.04, 1], leg: [-0.12, 0, 1], foot: [-0.3, 0, 1], hand: onThigh('Right', 0.78), pole: POLE_R },
  },
  { // 1: arm spread along the couch back, other hand on the knee, one leg out wide
    lean: [0.04, 1, -0.45], headX: 0.1, headY: -0.3,
    L: { up: [0.5, -0.04, 1], leg: [0.1, 0, 1], foot: [0.25, 0, 1], hand: onThigh('Left', 0.8), pole: POLE_L },
    R: { up: [-0.7, -0.1, 1], leg: [-0.35, 0, 1], foot: [-0.45, 0, 1], hand: onBack('Right'), pole: [-0.3, 0.6, -1] },
  },
  { // 2: leaning in, elbows on knees, hands hanging loose between them
    lean: [0, 1, 0.42], headX: -0.22, headY: 0.12,
    L: { up: [0.5, -0.04, 1], leg: [0.1, 0, 1], foot: [0.22, 0, 1], hand: lowBetween(0.05), pole: [1, -0.4, 0.2] },
    R: { up: [-0.5, -0.04, 1], leg: [-0.1, 0, 1], foot: [-0.22, 0, 1], hand: lowBetween(-0.05), pole: [-1, -0.4, 0.2] },
  },
  { // 3: left arm along the back, right hand on the knee, looking toward the laptop
    lean: [-0.04, 1, -0.4], headX: 0.1, headY: 0.3,
    L: { up: [0.7, -0.1, 1], leg: [0.35, 0, 1], foot: [0.45, 0, 1], hand: onBack('Left'), pole: [0.3, 0.6, -1] },
    R: { up: [-0.5, -0.04, 1], leg: [-0.1, 0, 1], foot: [-0.25, 0, 1], hand: onThigh('Right', 0.8), pole: POLE_R },
  },
];
type PoseQ = Record<string, Quaternion>;
const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const sm = (x: number) => x * x * (3 - 2 * x); // eases blend weights in and out (no instant start velocity)
const AX = new Vector3(1, 0, 0), AY = new Vector3(0, 1, 0), AZ = new Vector3(0, 0, 1);
const W = (o: Object3D) => o.getWorldPosition(new Vector3());

interface ArmLen { upper: number; fore: number }
/** Two-bone IK: put the wrist of `side` on `target`, with the elbow bent toward `pole`. */
function solveArm(g: (n: string) => Bone, len: ArmLen, side: string, target: Vector3, pole: Vector3, stable = false) {
  const arm = g(`${side}Arm`), fore = g(`${side}ForeArm`), hand = g(`${side}Hand`);
  const sh = W(arm);
  const to = target.clone().sub(sh);
  // soft reach limit: past 82 % of full extension the distance eases into the maximum (never a hard stop), so the elbow
  // bends and straightens gradually instead of snapping when the hand passes the edge of its reach
  const reach = (len.upper + len.fore) * 0.995, r0 = reach * 0.82, raw = to.length();
  const dist = Math.max(0.08, raw < r0 ? raw : r0 + (reach - r0) * (1 - Math.exp(-(raw - r0) / (reach - r0))));
  const dirT = to.normalize();
  const cosA = MathUtils.clamp((len.upper * len.upper + dist * dist - len.fore * len.fore) / (2 * len.upper * dist), -1, 1);
  const ang = Math.acos(cosA);
  const pl = pole.clone();
  pl.normalize();
  const perpRaw = pl.sub(dirT.clone().multiplyScalar(pl.dot(dirT)));
  let perp = perpRaw.clone().normalize();
  if (stable) {
    // when the arm points almost along the pole the elbow direction becomes ill-defined and would swing wildly:
    // fade to "elbow hangs down" as the sideways component vanishes (smooth, so no flip)
    const r = MathUtils.clamp((perpRaw.length() - 0.25) / 0.35, 0, 1), w = 1 - r * r * (3 - 2 * r);
    if (w > 0) {
      const down = AY.clone().multiplyScalar(-1); down.sub(dirT.clone().multiplyScalar(down.dot(dirT))).normalize();
      perp = perp.multiplyScalar(1 - w).addScaledVector(down, w).normalize();
    }
  }
  const elbowDir = dirT.clone().multiplyScalar(Math.cos(ang)).add(perp.multiplyScalar(Math.sin(ang))).normalize();
  aim(arm, fore, elbowDir);
  aim(fore, hand, target.clone().sub(W(fore)));
}

// ---- fingers: curl angles per joint (radians) for a relaxed hand and a closed grip
const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'] as const;
const RELAX: Record<string, number[]> = { Index: [0.12, 0.2, 0.16], Middle: [0.16, 0.24, 0.18], Ring: [0.2, 0.28, 0.2], Pinky: [0.24, 0.32, 0.22], Thumb: [0.1, 0.14, 0.08] };
const GRIP: Record<string, number[]> = { Index: [1.0, 1.25, 0.85], Middle: [1.1, 1.3, 0.9], Ring: [1.15, 1.35, 0.9], Pinky: [1.2, 1.4, 0.9], Thumb: [0.55, 0.6, 0.5] };
interface FingerJoint { bone: Bone; bind: Quaternion; axis: Vector3; side: 'Left' | 'Right'; finger: string; j: number }
type HandTarget = 'rest' | 'table' | 'mouth' | 'lap';
const TABLE_DIR = new Vector3(-0.86, 0, 0.51); // from the seat toward the side table (horizontal)
const MOUTH_LOCAL = new Vector3(0, 0.015, 0.1); // mouth position in the Head bone's space (model units)

export default function AvatarPlaceholder() {
  const { scene } = useGLTF(AVATAR_URL);
  const model = useMemo(() => cloneSkinned(scene) as Group, [scene]);
  const state = usePortfolioStore((s) => s.avatarState);
  const streaming = usePortfolioStore((s) => s.isStreaming);

  const bones = useRef<Record<string, Bone | undefined>>({});
  const poses = useRef<PoseQ[] | null>(null);
  const lens = useRef<Record<string, ArmLen>>({});
  const fingers = useRef<FingerJoint[]>([]);
  const cur = useRef<PoseQ>({});
  const from = useRef<PoseQ>({});
  const trans = useRef({ t0: 0, dur: 3, to: 0, active: false });
  const poseIdx = useRef(0);
  const switchNow = useRef(false);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);
  const nextSwitch = useRef(3.5);
  const head = useRef({ x: 0.22, y: 0 });
  const headRest = useRef(new Quaternion());
  const spineRest = useRef(new Quaternion());
  const blink = useRef<{ mesh: SkinnedMesh; idx: number }[]>([]);
  const nextBlink = useRef(2);
  const ring = useRef<Mesh>(null);
  const glow = useRef<PointLight>(null);
  const root = useRef<Group>(null);
  const emitter = useRef<Group>(null);
  // hose handling
  const arm = useRef({ phase: 'rest' as 'rest' | 'toHose' | 'hold' | 'toTable', t0: 0, dragUntil: 0, holdStart: 0, ikW: 0, lean: 0, push: 0, gripR: 0, cough: 0, coughArm: 0, mouthW: 0, tgt: new Vector3(), seg: { id: 'rest' as HandTarget, from: new Vector3(), t0: -9, dur: 1 }, init: false });
  const mouthPrev = useRef(new Vector3(-0.2, 1.4, 0.25));

  // Bake every pose once from the bind pose.
  useEffect(() => {
    const b: Record<string, Bone | undefined> = {};
    const blinkTargets: { mesh: SkinnedMesh; idx: number }[] = [];
    model.traverse((o) => {
      if ((o as Bone).isBone) b[o.name] = o as Bone;
      const m = o as SkinnedMesh;
      if (m.isMesh) {
        m.castShadow = true; m.frustumCulled = false;
        const dict = m.morphTargetDictionary;
        if (dict) for (const k of Object.keys(dict)) if (/blink/i.test(k) || /eyesClosed/i.test(k)) blinkTargets.push({ mesh: m, idx: dict[k] });
      }
    });
    bones.current = b;
    blink.current = blinkTargets;
    const g = (n: string) => b[n]!;
    const need = [...BONES, 'LeftToeBase', 'RightToeBase', 'LeftHand', 'RightHand', 'Head', 'Spine'];
    if (need.some((n) => !b[n])) { console.warn('Avatar rig is missing expected bones; leaving bind pose.'); return; }
    const bind: PoseQ = {};
    for (const n of BONES) bind[n] = g(n).quaternion.clone();
    headRest.current.copy(g('Head').quaternion);
    spineRest.current.copy(g('Spine').quaternion);
    const v3 = (d: Dir) => new Vector3(...d);
    const sync = () => { model.updateWorldMatrix(true, true); };
    const reset = () => { for (const n of BONES) g(n).quaternion.copy(bind[n]); sync(); };
    const capture = (): PoseQ => { const o: PoseQ = {}; for (const n of BONES) o[n] = g(n).quaternion.clone(); return o; };

    // measurements from the bind pose (feet flat on the floor)
    reset();
    const floorY = W(model).y;
    const shin: Record<string, number> = {};
    const toeDir: Record<string, Vector3> = {};
    const ankleH: Record<string, number> = {};
    for (const s of ['Left', 'Right']) {
      shin[s] = W(g(`${s}Leg`)).distanceTo(W(g(`${s}Foot`)));
      lens.current[s] = { upper: W(g(`${s}Arm`)).distanceTo(W(g(`${s}ForeArm`))), fore: W(g(`${s}ForeArm`)).distanceTo(W(g(`${s}Hand`))) };
      toeDir[s] = W(g(`${s}ToeBase`)).sub(W(g(`${s}Foot`))).normalize();
      ankleH[s] = W(g(`${s}Foot`)).y - floorY; // ankle height above the sole
    }
    // finger curl axes (palms assumed to face down in the bind pose)
    const joints: FingerJoint[] = [];
    for (const side of ['Left', 'Right'] as const) for (const finger of FINGERS) for (let j = 1; j <= 3; j++) {
      const bone = b[`${side}Hand${finger}${j}`];
      if (!bone) continue;
      const next = b[`${side}Hand${finger}${j + 1}`];
      const prev = j > 1 ? b[`${side}Hand${finger}${j - 1}`] : (b[`${side}Hand`] as Object3D);
      const d = (next ? W(next).sub(W(bone)) : W(bone).sub(W(prev!))).normalize();
      const n = new Vector3(0, -1, 0); n.sub(d.clone().multiplyScalar(n.dot(d))).normalize();
      const axisWorld = d.clone().cross(n).normalize();
      const axis = axisWorld.applyQuaternion(bone.getWorldQuaternion(new Quaternion()).invert()).normalize();
      joints.push({ bone, bind: bone.quaternion.clone(), axis, side, finger, j });
    }
    fingers.current = joints;

    handT.current = [];
    const baked: PoseQ[] = POSES.map((def) => {
      reset();
      aim(g('Hips'), g('Spine'), v3(def.lean));
      const ctx: Ctx = { up: {}, knee: {} };
      for (const [s, l] of [['Left', def.L], ['Right', def.R]] as const) {
        aim(g(`${s}UpLeg`), g(`${s}Leg`), v3(l.up));
        const knee = W(g(`${s}Leg`));
        // shin: horizontal heading from the pose, vertical solved so the sole rests on the rug
        const drop = knee.y - (RUG_TOP + ankleH[s]);
        const Ls = shin[s];
        const h = new Vector3(l.leg[0], 0, l.leg[2]).normalize();
        const dir = drop >= Ls ? new Vector3(0, -1, 0) : h.multiplyScalar(Math.sqrt(Ls * Ls - drop * drop)).setY(-drop).normalize();
        aim(g(`${s}Leg`), g(`${s}Foot`), dir);
        const yaw = Math.atan2(l.foot[0], l.foot[2]);
        aim(g(`${s}Foot`), g(`${s}ToeBase`), toeDir[s].clone().applyAxisAngle(AY, yaw));
        ctx.up[s] = W(g(`${s}UpLeg`));
        ctx.knee[s] = knee;
      }
      sync();
      const ht: Record<string, Vector3> = {};
      for (const [s, l] of [['Left', def.L], ['Right', def.R]] as const) { ht[s] = l.hand(ctx); solveArm(g, lens.current[s], s, ht[s], v3(l.pole)); }
      handT.current.push({ Left: ht.Left, pole: v3(def.L.pole) });
      return capture();
    });

    poses.current = baked;
    poseIdx.current = 0;
    for (const n of BONES) { cur.current[n] = baked[0][n].clone(); from.current[n] = baked[0][n].clone(); g(n).quaternion.copy(baked[0][n]); }
    sync();
  }, [model]);

  const handT = useRef<{ Left: Vector3; pole: Vector3 }[]>([]);
  const tmp = useMemo(() => new Quaternion(), []);
  const hq = useMemo(() => new Quaternion(), []);
  const pq = useMemo(() => new Quaternion(), []);
  const lq = useMemo(() => new Quaternion(), []);
  const mouth = useMemo(() => new Vector3(), []);
  const goal = useMemo(() => new Vector3(), []);
  const ctxRef = useMemo<Ctx>(() => ({ up: { Left: new Vector3(), Right: new Vector3() }, knee: { Left: new Vector3(), Right: new Vector3() } }), []);
  const BASE = useMemo(() => new Vector3(-0.1, 0, 0.05), []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const d = MathUtils.damp;
    const b = bones.current;
    const P = poses.current;
    const A = arm.current;
    const speaking = state === 'speaking' && streaming;
    const idle = state === 'idle';
    A.cough = d(A.cough, state === 'coughing' ? 1 : 0, 5, dt); // eases in and out, so a cough never starts or stops with a jolt
    A.coughArm = d(A.coughArm, state === 'coughing' ? 1 : 0, 2, dt); // the covering hand travels slowly: it may start far across the couch
    const cough = sm(A.cough) * Math.pow(Math.sin(t * 11), 2) * Math.min(1, 1 + Math.sin(t * 2.2)); // sin^2: smooth at both ends of every hack

    // ---- hose state machine: pick it up when a drag starts, put it back once he is idle again
    if (A.phase === 'rest' && !idle && state !== 'coughing') { A.phase = 'toHose'; A.t0 = t; }
    if (A.phase === 'toHose' && t - A.t0 > 1.2) { A.phase = 'hold'; A.holdStart = t; A.dragUntil = t + 1.3; }
    if (A.phase === 'hold' && idle && t - A.holdStart > 0.5) { A.phase = 'toTable'; A.t0 = t; }
    if (A.phase === 'toTable' && !idle && state !== 'coughing') { A.phase = 'hold'; A.dragUntil = t + 1.1; A.holdStart = t; }
    if (A.phase === 'toTable' && t - A.t0 > 1.5) A.phase = 'rest';
    const busy = A.phase !== 'rest' || state === 'coughing';

    // ---- pose sequencing: drift into a new seated pose every 8-11 s (not while smoking / coughing)
    if (P) {
      const tr = trans.current;
      const armsFree = !busy && A.ikW < 0.01 && A.lean < 0.01 && A.coughArm < 0.01;
      if (armsFree && !tr.active && (t > nextSwitch.current || switchNow.current)) {
        let n = poseIdx.current;
        if (switchNow.current) n = (n + 1) % P.length; // a click moves him on to the next pose
        else while (n === poseIdx.current) n = Math.floor(Math.random() * P.length);
        switchNow.current = false;
        for (const k of BONES) from.current[k].copy(cur.current[k]);
        Object.assign(tr, { t0: t, dur: 2.8 + Math.random() * 1.2, to: n, active: true });
        poseIdx.current = n;
      }
      const k = tr.active ? Math.min((t - tr.t0) / tr.dur, 1) : 1;
      for (const n of BONES) {
        const bone = b[n]; if (!bone) continue;
        const target = P[poseIdx.current][n];
        if (tr.active) {
          const kk = MathUtils.clamp((k - DELAY[n]) / (1 - 0.3), 0, 1);
          cur.current[n].slerpQuaternions(from.current[n], target, smoother(kk));
        } else cur.current[n].copy(target);
        bone.quaternion.copy(cur.current[n]);
      }
      if (tr.active && k >= 1) { tr.active = false; nextSwitch.current = t + 7 + Math.random() * 4; }
    }

    if (P && b.Spine && b.Head && b.RightArm && b.RightHand) {
      const g = (n: string) => b[n]!;
      model.updateWorldMatrix(true, true);
      ctxRef.up.Left.copy(W(g('LeftUpLeg'))); ctxRef.up.Right.copy(W(g('RightUpLeg')));
      ctxRef.knee.Left.copy(W(g('LeftLeg'))); ctxRef.knee.Right.copy(W(g('RightLeg')));
      const def = POSES[poseIdx.current];
      const restHand = def.R.hand(ctxRef);
      const lapHand = onThigh('Right', 0.45)(ctxRef);
      const shoulder = W(g('RightArm'));

      // where is the right hand headed? One eased, deliberate move per target (no chasing, no overshoot).
      const prog = A.phase === 'toHose' ? (t - A.t0) / 1.2 : A.phase === 'toTable' ? (t - A.t0) / 1.5 : 1;
      const tableWrist = HOSE_REST_WORLD.clone().add(new Vector3(0.06, 0.1, 0.1));
      mouth.copy(mouthPrev.current); // planning uses last frame's mouth; the exact one is re-read after the head is posed
      // the hose arrives from the shisha side: the hand grips it just behind the mouthpiece, on that same line
      const hoseDir = HOSE_REST_WORLD.clone().sub(mouth); hoseDir.y *= 0.35; hoseDir.normalize();
      const mouthWrist = mouth.clone().addScaledVector(hoseDir, 0.2).add(new Vector3(0, -0.02, 0));
      const wantId: HandTarget = A.phase === 'rest' ? 'rest' : A.phase === 'hold' ? (state === 'inhaling' || t < A.dragUntil ? 'mouth' : 'lap') : 'table';
      if (!A.init) { A.tgt.copy(restHand); A.seg = { id: 'rest', from: restHand.clone(), t0: -9, dur: 1 }; A.init = true; }
      if (wantId !== A.seg.id) {
        const dur = wantId === 'mouth' ? 1.0 : wantId === 'lap' ? 0.9 : 1.1;
        A.seg = { id: wantId, from: A.seg.id === 'rest' && A.ikW < 0.5 ? W(g('RightHand')) : A.tgt.clone(), t0: t, dur };
      }
      const goalLive = wantId === 'rest' ? restHand : wantId === 'table' ? tableWrist : wantId === 'mouth' ? mouthWrist : lapHand;
      const kSeg = MathUtils.clamp((t - A.seg.t0) / A.seg.dur, 0, 1);
      A.tgt.copy(A.seg.from).lerp(goalLive, smoother(kSeg));
      A.tgt.y += Math.sin(Math.PI * kSeg) * 0.05; // gentle arc so the hand doesn't slide through the body
      // keep the hand out of the torso: push the wrist target outside a chest capsule (spine -> lower chin)
      A.push = d(A.push, wantId === 'table' || wantId === 'mouth' ? 0.27 : 0, 6, dt);
      if (A.push > 0.002) {
        const c0 = W(g('Spine')), c1 = W(g('Head')); c1.lerp(c0, 0.45);
        const ax = c1.clone().sub(c0), len2 = ax.lengthSq();
        const u = MathUtils.clamp(A.tgt.clone().sub(c0).dot(ax) / len2, 0, 1);
        const onAxis = c0.clone().addScaledVector(ax, u);
        const off = A.tgt.clone().sub(onAxis); off.y *= 0.3;
        const R = A.push, dl = off.length(), y0 = A.tgt.y;
        if (dl < R) { if (dl < 1e-4) off.set(TABLE_DIR.x, 0, TABLE_DIR.z); off.setLength(R); A.tgt.copy(onAxis).add(off).setY(y0); }
      }
      const settled = A.phase === 'rest' && kSeg >= 1;
      A.ikW = d(A.ikW, settled ? 0 : 1, 7, dt);

      // lean toward the table only while the hand is out there; fixed direction, so nothing feeds back
      const leanGoal = wantId === 'table' ? 1 : wantId === 'mouth' ? 0.12 : wantId === 'lap' ? 0.08 : 0;
      A.lean = d(A.lean, leanGoal, 2.4, dt);
      const dv = new Vector3(TABLE_DIR.x, 0, TABLE_DIR.z);

      // ---- spine: breathing + cough + reach lean (world-space tilt toward the target)
      g('Spine').quaternion.copy(spineRest.current).multiply(tmp.setFromAxisAngle(AX, Math.sin(t * 1.5) * 0.012 + cough * 0.28));
      if (A.lean > 0.002) {
        const D = dv.clone().normalize();
        const axis = new Vector3(D.z, 0, -D.x);
        lq.setFromAxisAngle(axis, A.lean * 0.5);
        g('Spine').parent!.updateWorldMatrix(true, false);
        g('Spine').parent!.getWorldQuaternion(pq);
        g('Spine').quaternion.premultiply(tmp.copy(pq).invert().multiply(lq).multiply(pq));
        if (root.current) root.current.position.set(BASE.x + D.x * A.lean * 0.1, 0, BASE.z + D.z * A.lean * 0.1);
      } else if (root.current) root.current.position.copy(BASE);

      // ---- head: pose look-direction + organic sway, eased
      const tx = def.headX - A.lean * 0.2 + (state === 'coughing' ? 0.1 + cough * 0.55 : state === 'inhaling' ? -0.2 : speaking ? Math.sin(t * 7) * 0.05 : 0);
      const ty = busy || speaking ? 0 : def.headY;
      head.current.x = d(head.current.x, tx, 2.2, dt);
      head.current.y = d(head.current.y, ty, 1.6, dt);
      const sx = Math.sin(t * 0.7) * 0.02 + Math.sin(t * 1.9) * 0.008;
      const sy = Math.sin(t * 0.45 + 1) * 0.035 + Math.sin(t * 1.3) * 0.008;
      const sz = Math.sin(t * 0.6 + 2) * 0.005;
      hq.copy(headRest.current)
        .multiply(tmp.setFromAxisAngle(AX, head.current.x + sx))
        .multiply(tmp.setFromAxisAngle(AY, head.current.y + sy))
        .multiply(tmp.setFromAxisAngle(AZ, sz));
      g('Head').quaternion.copy(hq);
      model.updateWorldMatrix(true, true);

      // exact mouth for this frame (head is posed now)
      const mouthNow = g('Head').localToWorld(MOUTH_LOCAL.clone());
      mouthPrev.current.copy(mouthNow);
      mouthWorld.copy(mouthNow);
      const atMouth = A.phase === 'hold' && (state === 'inhaling' || t < A.dragUntil);
      A.mouthW = d(A.mouthW, atMouth ? 1 : 0, 10, dt);

      // ---- right arm IK (blended over the baked pose so it joins and leaves seamlessly)
      if (A.ikW > 0.002) {
        const q0a = g('RightArm').quaternion.clone(), q0f = g('RightForeArm').quaternion.clone();
        // elbow flares away from the torso axis (out to the side and a little forward), so the upper arm never tucks into the chest
        const sp = W(g('Spine')), hd = W(g('Head')); hd.lerp(sp, 0.45);
        const axv = hd.clone().sub(sp), sh0 = W(g('RightArm'));
        const ax0 = sp.clone().addScaledVector(axv, MathUtils.clamp(sh0.clone().sub(sp).dot(axv) / axv.lengthSq(), 0, 1));
        const out = sh0.clone().sub(ax0).setY(0); if (out.lengthSq() < 1e-6) out.set(-1, 0, 0);
        const pole = out.normalize().multiplyScalar(1).add(new Vector3(0, -0.6, 0.45));
        solveArm(g, lens.current.Right, 'Right', A.tgt, pole, true);
        if (A.mouthW > 0.05) {
          // second pass: shift the wrist so the palm point lands exactly on the mouth, wherever he is sitting
          g('RightHand').updateWorldMatrix(true, false);
          const palm = g('RightHand').localToWorld(new Vector3(0, 0.07, 0.015));
          const hd2 = HOSE_REST_WORLD.clone().sub(mouthNow); hd2.y *= 0.35; hd2.normalize();
          const holdPoint = mouthNow.clone().addScaledVector(hd2, 0.09); // palm grips the hose ~9 cm behind the mouthpiece, on the hose line
          const err = holdPoint.sub(palm); if (err.length() > 0.1) err.setLength(0.1);
          const fix = A.tgt.clone().add(err.multiplyScalar(sm(A.mouthW)));
          solveArm(g, lens.current.Right, 'Right', fix, pole, true);
        }
        g('RightArm').quaternion.slerpQuaternions(q0a, g('RightArm').quaternion.clone(), sm(A.ikW));
        g('RightForeArm').quaternion.slerpQuaternions(q0f, g('RightForeArm').quaternion.clone(), sm(A.ikW));
      }
      // ---- free left arm stays planted where its pose put it while the torso leans (no flailing)
      if (A.lean > 0.002 && handT.current[poseIdx.current]) {
        const ht = handT.current[poseIdx.current];
        const w = sm(MathUtils.clamp(A.lean * 4, 0, 1));
        const q0a = g('LeftArm').quaternion.clone(), q0f = g('LeftForeArm').quaternion.clone();
        const off = new Vector3(TABLE_DIR.x, 0, TABLE_DIR.z).normalize().multiplyScalar(A.lean * 0.1);
        solveArm(g, lens.current.Left, 'Left', ht.Left.clone().add(off), ht.pole, true);
        g('LeftArm').quaternion.slerpQuaternions(q0a, g('LeftArm').quaternion.clone(), w);
        g('LeftForeArm').quaternion.slerpQuaternions(q0f, g('LeftForeArm').quaternion.clone(), w);
      }
      // ---- left hand covers his mouth while he coughs
      if (A.coughArm > 0.01) {
        const q0a = g('LeftArm').quaternion.clone(), q0f = g('LeftForeArm').quaternion.clone();
        const mouthNow = g('Head').localToWorld(MOUTH_LOCAL.clone());
        solveArm(g, lens.current.Left, 'Left', mouthNow.add(new Vector3(0.02, -0.075, 0.05)), new Vector3(1, -0.8, 0), true);
        g('LeftArm').quaternion.slerpQuaternions(q0a, g('LeftArm').quaternion.clone(), sm(A.coughArm));
        g('LeftForeArm').quaternion.slerpQuaternions(q0f, g('LeftForeArm').quaternion.clone(), sm(A.coughArm));
      }

      // ---- fingers: relaxed curl, closing around the hose; left hand makes a loose fist for the cough
      const gripGoal = A.phase === 'hold' ? 1 : A.phase === 'toHose' ? (prog > 0.6 ? 1 : 0) : A.phase === 'toTable' ? (prog > 0.88 ? 0 : 1) : 0;
      A.gripR = d(A.gripR, gripGoal, 9, dt);
      for (const f of fingers.current) {
        const w = f.side === 'Right' ? A.gripR : A.coughArm * 0.75;
        const r = RELAX[f.finger][f.j - 1], gr = GRIP[f.finger][f.j - 1];
        const idleMove = Math.sin(t * 0.8 + f.j + (f.side === 'Left' ? 1 : 0) * 2 + FINGERS.indexOf(f.finger as typeof FINGERS[number])) * 0.03 * (1 - w);
        f.bone.quaternion.copy(f.bind).multiply(tmp.setFromAxisAngle(f.axis, MathUtils.lerp(r, gr, w) + idleMove));
      }

      // ---- publish the palm position and how much the hose is in the hand
      g('RightHand').updateWorldMatrix(true, false);
      gripWorld.copy(g('RightHand').localToWorld(new Vector3(0, 0.07, 0.015)));
      const holdGoal = A.phase === 'hold' ? 1 : A.phase === 'toTable' ? (prog > 0.9 ? 0 : 1) : 0;
      hold.w = d(hold.w, holdGoal, A.phase === 'toTable' ? 7 : 14, dt);
      hold.m = A.mouthW;

      // ---- smoke comes out of the mouth wherever the head is
      if (emitter.current && root.current) {
        const m = g('Head').localToWorld(MOUTH_LOCAL.clone());
        emitter.current.position.copy(root.current.worldToLocal(m));
      }
    }

    // ---- blinking (morph targets, if the avatar has them)
    if (blink.current.length) {
      let v = 0;
      if (t > nextBlink.current) {
        const p = (t - nextBlink.current) / 0.16;
        if (p >= 1) nextBlink.current = t + 2.5 + Math.random() * 3.5; else v = Math.sin(p * Math.PI);
      }
      for (const { mesh, idx } of blink.current) if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[idx] = v;
    }

    if (glow.current) glow.current.intensity = d(glow.current.intensity, state === 'inhaling' ? 3 : 0.5, 4, dt);
    if (ring.current) (ring.current.material as MeshStandardMaterial).color.set(RING[state]);
  });

  return (
    <group ref={root} name="Avatar" position={[-0.1, 0, 0.05]}>
      {/* invisible torso + head proxy: lets the wall board hide behind him without raycasting the skinned mesh */}
      <primitive object={avatarProxy} position={[0, 1.05, -0.2]} />
      <primitive
        object={model}
        position={SEAT_OFFSET.toArray()}
        scale={AVATAR_SCALE}
        onClick={(e: ThreeEvent<MouseEvent>) => { if (!fromCanvas(e)) return; e.stopPropagation(); switchNow.current = true; }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHovered(true); }}
        onPointerOut={() => setHovered(false)}
      />
      <mesh ref={ring} position={[0, RUG_TOP + 0.01, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.6, 0.012, 8, 48]} /><meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.5} />
      </mesh>
      <pointLight ref={glow} position={[-0.1, 1.4, 0.5]} color="#ffb347" distance={2} intensity={0.5} />
      <group ref={emitter} position={[0, 1.38, 0.12]}>
        <Smoke mode="exhale" count={70} drift={[0, 0.45, 0.95]} size={0.15} spread={0.12} rate={1.0} peak={0.8} />
        <Smoke mode="exhale" count={34} drift={[0.08, 0.7, 0.5]} size={0.12} spread={0.1} rate={0.8} peak={0.6} />
      </group>
    </group>
  );
}

useGLTF.preload(AVATAR_URL);
