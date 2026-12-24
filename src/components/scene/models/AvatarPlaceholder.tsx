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
  MathUtils, Matrix4, Quaternion, Vector3,
  type Bone, type Group, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial, type Object3D, type PointLight, type SkinnedMesh,
} from 'three';
import { usePortfolioStore, type AvatarState } from '@/store/usePortfolioStore';
import Smoke from './Smoke';
import { HOSE_REST_WORLD, fromCanvas, gripWorld, hold, hoseSync, mouthWorld } from './holdState';
import { avatarProxy } from './occluders';
import Tier from '../Tier';
import { DRACO } from '../draco';

export const AVATAR_URL = '/models/me3d.min.glb';
// Hips bone sits at y=0.9 in the GLB; seat cushion top is y=0.4 on the couch.
export const AVATAR_SCALE = 1.25;
// Keeps the hips on the seat after scaling: seat hips y = 0.52 = 0.9*scale + offset.
const SEAT_OFFSET = new Vector3(0, 0.52 - 0.9 * AVATAR_SCALE, 0.06); // slight slouch: hips forward so the reclined back (lean -0.5) rests on the backrest cushion (measured ~5 mm sink, no clipping)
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
type Ctx = { up: Record<string, Vector3>; knee: Record<string, Vector3>; sh: Record<string, Vector3> };
// palm: world-space finger direction (f) and palm normal (n, the way the palm faces); without it the hand keeps its bind orientation
interface Cross { onto: 'Left' | 'Right'; pole: Dir; toes: Dir }
// cross: this leg crosses over the other one (its ankle on the other knee) instead of planting the foot on the rug
interface Limbs { up: Dir; leg: Dir; foot: Dir; hand: (c: Ctx) => Vector3; pole: Dir; palm?: { f: Dir; n: Dir }; cross?: Cross }
// hose: the right hand keeps the mouthpiece at chest height in this pose (otherwise it lies on the table).
// auto: part of the random idle cycle (false = only reached by clicking him). gesture: the free left hand talks while he speaks.
interface PoseDef { lean: Dir; L: Limbs; R: Limbs; headX: number; headY: number; horns?: boolean; headbang?: boolean; hose?: boolean; auto?: boolean; gesture?: boolean }
const BONES = ['Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'] as const;
// stagger: torso leads, limbs follow (fraction of the transition each bone waits before starting)
const DELAY: Record<string, number> = { Hips: 0, LeftUpLeg: 0.05, RightUpLeg: 0.1, LeftLeg: 0.12, RightLeg: 0.17, LeftFoot: 0.2, RightFoot: 0.25, LeftArm: 0.1, RightArm: 0.05, LeftForeArm: 0.2, RightForeArm: 0.15, LeftHand: 0.25, RightHand: 0.2 };

/** Top surface of the rug under the couch (see RoomEnvironment); the shoes rest on it. */
export const RUG_TOP = 0.026;
const FOOT_FLEX = 0.1; // crossed foot: small lean of the toes past 90 deg to the shin, like a relaxed ankle
const ANKLE_ON_KNEE = 0.13; // crossed leg: ankle height above the supporting knee joint (knee + both legs' thickness)
// Reclined, the shoulders sit ~37 cm behind the hips, so the thighs are out of reach (arms would lock straight):
// resting hands go on the stomach (~85-90 % of reach) or along the top of the backrest (~75 %).
const hipMid = (c: Ctx) => c.up.Left.clone().add(c.up.Right).multiplyScalar(0.5);
const onBelly = (dx: number, dy = 0.35, dz = 0.1) => (c: Ctx) => hipMid(c).add(new Vector3(dx, dy, dz));
const drape = (side: 'Left' | 'Right') => (c: Ctx) => c.sh[side].clone().add(new Vector3(side === 'Left' ? 0.52 : -0.52, 0.04, -0.16));
const hornsUp = (side: 'Left' | 'Right') => (c: Ctx) => c.sh[side].clone().add(new Vector3(side === 'Left' ? 0.16 : -0.16, 0.14, 0.3)); // fists up in front of the shoulders
/** Left hand resting on top of the left thigh, a hand's width in front of the hip. */
const onThigh = (c: Ctx) => c.up.Left.clone().add(new Vector3(0.09, 0.12, 0.2));
/** Hose hand: wrist in front of the right side of the chest, so the mouthpiece in the fist sits ~15-20 cm under the chin. */
// (the mouth sits ~22 cm above the shoulder line, so a wrist ~6 cm under it puts the fist ~17 cm under the chin)
export const chestHold = (c: Ctx) => c.sh.Left.clone().lerp(c.sh.Right, 0.8).add(new Vector3(0, -0.1, 0.4)); // in front of the right pec, far enough out that the forearm clears the chest
const THIGH_L: Dir = [0.8, -0.3, -1]; // elbow back and out: the forearm angles down onto the thigh
const CHEST_R: Dir = [-1, -0.9, 0.55]; // elbow down by the ribs, a little forward so the forearm stays outside the torso
const PALM_THIGH_L = { f: [-0.1, -0.25, 1] as Dir, n: [0.15, -1, 0.1] as Dir }; // palm down on the thigh, fingers toward the knee
const BELLY_L: Dir = [1, -0.6, -0.3], BELLY_R: Dir = [-1, -0.6, -0.3]; // elbows hang out to the side, resting on the couch
const DRAPE_L: Dir = [0.3, 0.1, -1], DRAPE_R: Dir = [-0.3, 0.1, -1]; // elbow back, so the arm lies along the top of the backrest
const HORNS_L: Dir = [1, -1, 0.1], HORNS_R: Dir = [-1, -1, 0.1]; // elbows down and out, forearms up
// Hand orientations (world space). Without these the hand keeps its T-pose twist relative to the forearm, which on a bent arm
// turns the palm up/sideways and reads as gripping something.
const PALM_BELLY = { L: { f: [-0.5, -0.85, 0] as Dir, n: [0, -0.45, -0.89] as Dir }, R: { f: [0.5, -0.85, 0] as Dir, n: [0, -0.45, -0.89] as Dir } }; // flat on the stomach, fingers angled down toward the middle
const PALM_DRAPE = { L: { f: [1, 0, -0.25] as Dir, n: [0, -1, 0] as Dir }, R: { f: [-1, 0, -0.25] as Dir, n: [0, -1, 0] as Dir } }; // palm down on top of the backrest
const PALM_HORNS = { L: { f: [0.15, 1, 0.15] as Dir, n: [-0.2, 0, 1] as Dir }, R: { f: [-0.15, 1, 0.15] as Dir, n: [0.2, 0, 1] as Dir } }; // fingers up, palm out toward the room
// Crossed leg, "ankle on knee" (figure four): this leg's ankle rests on top of the other knee, its own knee pointing out to the side.
const crossOnto = (onto: 'Left' | 'Right'): Cross => ({ onto, pole: onto === 'Right' ? [1, 0, 0] : [-1, 0, 0], toes: [0, 1, 0.35] }); // toes up and a bit toward the room
const WIDE_L = { up: [0.55, -0.04, 1] as Dir, leg: [0.12, 0, 1] as Dir, foot: [0.3, 0, 1] as Dir };
const WIDE_R = { up: [-0.55, -0.04, 1] as Dir, leg: [-0.12, 0, 1] as Dir, foot: [-0.3, 0, 1] as Dir };
// supporting leg under a crossed one: straight ahead, so the crossed shin lies flat across it and the crossed knee can open out (~57 deg bend)
const PLANT_L = { up: [0, -0.04, 1] as Dir, leg: [0.03, 0, 1] as Dir, foot: [0.12, 0, 1] as Dir };
const PLANT_R = { up: [0, -0.04, 1] as Dir, leg: [-0.03, 0, 1] as Dir, foot: [-0.12, 0, 1] as Dir };
// relaxed: thighs ~10 deg closer together than the wide stance, shins a touch apart at the ankles, feet turned slightly out
const EASY_L = { up: [0.34, -0.04, 1] as Dir, leg: [0.1, 0, 1] as Dir, foot: [0.26, 0, 1] as Dir };
const EASY_R = { up: [-0.34, -0.04, 1] as Dir, leg: [-0.06, 0, 1] as Dir, foot: [-0.2, 0, 1] as Dir };

const POSES: PoseDef[] = [
  { // 0: relaxed (default): left hand on the seat cushion, hose in the right hand at chest height
    lean: [0, 1, -0.22], headX: 0.12, headY: 0.06, hose: true, auto: true, gesture: true, // ~12 deg recline: sitting back, not slumped
    L: { ...EASY_L, hand: onThigh, pole: THIGH_L, palm: PALM_THIGH_L },
    R: { ...EASY_R, hand: chestHold, pole: CHEST_R },
  },
  { // 1: left ankle on the right knee, left arm along the backrest, hose in the right hand
    lean: [0, 1, -0.5], headX: 0.22, headY: 0.1, hose: true, auto: true,
    L: { ...PLANT_L, cross: crossOnto('Right'), hand: drape('Left'), pole: DRAPE_L, palm: PALM_DRAPE.L },
    R: { ...PLANT_R, hand: chestHold, pole: CHEST_R },
  },
  { // 2: mirror: right ankle on the left knee, right arm along the backrest, left hand on the stomach (hose on the table)
    lean: [0, 1, -0.5], headX: 0.22, headY: -0.1, auto: true,
    L: { ...PLANT_L, hand: onBelly(0.12), pole: BELLY_L, palm: PALM_BELLY.L },
    R: { ...PLANT_R, cross: crossOnto('Left'), hand: drape('Right'), pole: DRAPE_R, palm: PALM_DRAPE.R },
  },
  { // 3: "T": both arms spread along the top of the backrest (click only; hose goes down first)
    lean: [0, 1, -0.5], headX: 0.22, headY: 0,
    L: { ...WIDE_L, hand: drape('Left'), pole: DRAPE_L, palm: PALM_DRAPE.L },
    R: { ...WIDE_R, hand: drape('Right'), pole: DRAPE_R, palm: PALM_DRAPE.R },
  },
  { // 4: sitting up, rock horns with both hands, headbanging (click only; hose goes down first)
    lean: [0, 1, -0.22], headX: 0.05, headY: 0, horns: true, headbang: true,
    L: { ...WIDE_L, hand: hornsUp('Left'), pole: HORNS_L, palm: PALM_HORNS.L },
    R: { ...WIDE_R, hand: hornsUp('Right'), pole: HORNS_R, palm: PALM_HORNS.R },
  },
];
const AUTO = POSES.map((p, i) => (p.auto ? i : -1)).filter((i) => i >= 0);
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
  // runtime solves only: in the last 7 % of the reach the distance eases into the maximum (never a hard stop), so the elbow
  // bends and straightens gradually instead of snapping when a moving hand passes the edge of its reach.
  // Baked poses keep the exact clamp so a planted hand lands precisely on its target.
  const reach = (len.upper + len.fore) * 0.995, r0 = reach * 0.93, raw = to.length();
  const dist = stable
    ? Math.max(0.08, raw < r0 ? raw : r0 + (reach - r0) * (1 - Math.exp(-(raw - r0) / (reach - r0))))
    : MathUtils.clamp(raw, 0.08, reach);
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

/** Two-bone IK for a leg: ankle of `side` onto `target`, knee bent toward `pole` (bake time only). */
function solveLeg(g: (n: string) => Bone, thigh: number, shin: number, side: string, target: Vector3, pole: Vector3, kneecap: Vector3) {
  const up = g(`${side}UpLeg`), knee = g(`${side}Leg`), foot = g(`${side}Foot`);
  const to = target.clone().sub(W(up)), dist = MathUtils.clamp(to.length(), 0.1, (thigh + shin) * 0.995), dirT = to.normalize();
  const ang = Math.acos(MathUtils.clamp((thigh * thigh + dist * dist - shin * shin) / (2 * thigh * dist), -1, 1));
  const pl = pole.clone().normalize(); const perp = pl.sub(dirT.clone().multiplyScalar(pl.dot(dirT))).normalize();
  aim(up, knee, dirT.clone().multiplyScalar(Math.cos(ang)).add(perp.multiplyScalar(Math.sin(ang))).normalize());
  // the knee is a hinge: twist the thigh about its own axis so the kneecap faces away from the shin. Otherwise the shin
  // swings out in whatever plane the minimal aim left, and the knee visibly bends sideways.
  const axis = W(knee).sub(W(up)).normalize();
  const flat = (v: Vector3) => v.sub(axis.clone().multiplyScalar(v.dot(axis))).normalize();
  const cur = flat(kneecap.clone().applyQuaternion(up.getWorldQuaternion(new Quaternion())));
  const want = flat(W(knee).sub(target)); // kneecap points opposite the shin
  const twist = Math.atan2(cur.clone().cross(want).dot(axis), cur.dot(want));
  const wq = new Quaternion().setFromAxisAngle(axis, twist).multiply(up.getWorldQuaternion(new Quaternion()));
  up.quaternion.copy(up.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(wq));
  up.updateMatrixWorld(true);
  aim(knee, foot, target.clone().sub(W(knee)));
}

const palmBasis = (f: Vector3, n: Vector3) => {
  const N = n.clone().normalize(), F = f.clone().sub(N.clone().multiplyScalar(f.dot(N))).normalize();
  return new Matrix4().makeBasis(F, N, F.clone().cross(N));
};
/** Turn `hand` (or a foot) so its finger direction / palm normal (`frame`, in bone-local space) match the world-space `f` / `n`. */
function orientHand(hand: Bone, frame: { f: Vector3; n: Vector3 }, f: Vector3, n: Vector3) {
  const qw = new Quaternion().setFromRotationMatrix(palmBasis(f, n).multiply(palmBasis(frame.f, frame.n).transpose()));
  hand.parent!.updateWorldMatrix(true, false);
  hand.quaternion.copy(hand.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(qw));
  hand.updateMatrixWorld(true);
}

// ---- fingers: curl angles per joint (radians) for a relaxed hand and a closed grip
const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'] as const;
const RELAX: Record<string, number[]> = { Index: [0.08, 0.12, 0.08], Middle: [0.1, 0.14, 0.1], Ring: [0.12, 0.16, 0.1], Pinky: [0.14, 0.18, 0.12], Thumb: [0.05, 0.08, 0.05] }; // nearly flat: a resting hand, not a grip
const HORNS: Record<string, number[]> = { Index: [0, 0.03, 0], Middle: [1.35, 1.5, 1.0], Ring: [1.35, 1.5, 1.0], Pinky: [0, 0.03, 0], Thumb: [0.8, 0.7, 0.5] }; // \m/ index + pinky up, thumb over the curled middle/ring
const GRIP: Record<string, number[]> = { Index: [1.0, 1.25, 0.85], Middle: [1.1, 1.3, 0.9], Ring: [1.15, 1.35, 0.9], Pinky: [1.2, 1.4, 0.9], Thumb: [0.55, 0.6, 0.5] };
interface FingerJoint { bone: Bone; bind: Quaternion; axis: Vector3; side: 'Left' | 'Right'; finger: string; j: number }
type HandTarget = 'rest' | 'table' | 'mouth' | 'chest';
// ---- entrance: hidden until the room is ready, then he drops from above onto the couch (squash, bounce, floor shockwave)
const INTRO_DELAY = 0.55; // s after the scene is ready: the loader is half way through lifting
const FALL_T = 0.78; // s of free fall
const FALL_H = 3.4; // m above the seat: starts out of frame, above the camera
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const TABLE_DIR = new Vector3(-0.86, 0, 0.51); // from the seat toward the side table (horizontal)
const MOUTH_LOCAL = new Vector3(0, 0.015, 0.1); // mouth position in the Head bone's space (model units)

export default function AvatarPlaceholder() {
  const { scene } = useGLTF(AVATAR_URL, DRACO);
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
  const nextSwitch = useRef(12); // hold the relaxed opening pose for a while before drifting
  const head = useRef({ x: 0.22, y: 0 });
  const headRest = useRef(new Quaternion());
  const spineRest = useRef(new Quaternion());
  const spine2Rest = useRef(new Quaternion());
  const blink = useRef<{ mesh: SkinnedMesh; idx: number }[]>([]);
  const nextBlink = useRef(2);
  const ring = useRef<Mesh>(null);
  const glow = useRef<PointLight>(null);
  const root = useRef<Group>(null);
  const shock = useRef<Mesh>(null);
  // start: scene time the drop begins (-1 until the room is ready); skip: reduced motion, he is simply there
  const intro = useRef({ start: -1, done: false, skip: reducedMotion() });
  const emitter = useRef<Group>(null);
  // hose handling
  const arm = useRef({ phase: 'rest' as 'rest' | 'toHose' | 'hold' | 'toTable', t0: 0, dragUntil: 0, holdStart: 0, pending: -1, prevState: 'idle' as AvatarState, talk: 0, tuck: 1, gaze: { x: 0, y: 0 }, ikW: 0, lean: 0, push: 0, gripR: 0, cough: 0, coughArm: 0, mouthW: 0, horns: 0, bang: 0, tgt: new Vector3(), seg: { id: 'rest' as HandTarget, from: new Vector3(), t0: -9, dur: 1 }, init: false, startHeld: false });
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
    if (b.Spine2) spine2Rest.current.copy(b.Spine2.quaternion);
    const v3 = (d: Dir) => new Vector3(...d);
    const sync = () => { model.updateWorldMatrix(true, true); };
    const reset = () => { for (const n of BONES) g(n).quaternion.copy(bind[n]); sync(); };
    const capture = (): PoseQ => { const o: PoseQ = {}; for (const n of BONES) o[n] = g(n).quaternion.clone(); return o; };

    // measurements from the bind pose (feet flat on the floor)
    reset();
    const floorY = W(model).y;
    const shin: Record<string, number> = {};
    const thigh: Record<string, number> = {};
    const toeDir: Record<string, Vector3> = {};
    const ankleH: Record<string, number> = {};
    for (const s of ['Left', 'Right']) {
      shin[s] = W(g(`${s}Leg`)).distanceTo(W(g(`${s}Foot`)));
      thigh[s] = W(g(`${s}UpLeg`)).distanceTo(W(g(`${s}Leg`)));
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
    // each hand's finger direction and palm normal, in its own local space (from the bind pose)
    const handFrame: Record<string, { f: Vector3; n: Vector3 } | undefined> = {};
    for (const side of ['Left', 'Right'] as const) {
      const hb = g(`${side}Hand`), mid = b[`${side}HandMiddle1`], idx = b[`${side}HandIndex1`], pky = b[`${side}HandPinky1`];
      handBind.current[side] = hb.quaternion.clone();
      if (!mid || !idx || !pky) continue;
      const f = W(mid).sub(W(hb)).normalize(), across = W(idx).sub(W(pky));
      const n = (side === 'Left' ? f.clone().cross(across) : across.clone().cross(f)).normalize(); // palm side
      const inv = hb.getWorldQuaternion(new Quaternion()).invert();
      handFrame[side] = { f: f.applyQuaternion(inv), n: n.applyQuaternion(inv) };
    }
    handFrameRef.current = handFrame;

    // each foot's toe direction and sole normal (straight down in the bind pose), in its own local space
    const kneecap: Record<string, Vector3> = {}; // front of the knee (+z in the bind pose), in each thigh's local space
    for (const side of ['Left', 'Right']) kneecap[side] = new Vector3(0, 0, 1).applyQuaternion(g(`${side}UpLeg`).getWorldQuaternion(new Quaternion()).invert());
    const footFrame: Record<string, { f: Vector3; n: Vector3 } | undefined> = {};
    for (const side of ['Left', 'Right'] as const) {
      const inv = g(`${side}Foot`).getWorldQuaternion(new Quaternion()).invert();
      footFrame[side] = { f: W(g(`${side}ToeBase`)).sub(W(g(`${side}Foot`))).normalize().applyQuaternion(inv), n: new Vector3(0, -1, 0).applyQuaternion(inv) };
    }

    handT.current = [];
    const baked: PoseQ[] = POSES.map((def) => {
      reset();
      aim(g('Hips'), g('Spine'), v3(def.lean));
      const ctx: Ctx = { up: {}, knee: {}, sh: {} };
      // planted legs first: a crossed leg rests its ankle on the other (already placed) knee
      const legs = ([['Left', def.L], ['Right', def.R]] as const).slice().sort((a, b2) => Number(!!a[1].cross) - Number(!!b2[1].cross));
      for (const [s, l] of legs) {
        if (l.cross) {
          const other = ctx.knee[l.cross.onto];
          const ankle = other.clone().add(new Vector3(l.cross.onto === 'Right' ? 0.04 : -0.04, ANKLE_ON_KNEE, -0.07)); // just above and inside the knee, on the thigh
          solveLeg(g, thigh[s], shin[s], s, ankle, v3(l.cross.pole), kneecap[s]);
          // flexed foot: toes point up, ~90 deg to the shin (a pointed foot along the shin line reads as ballet)
          const shinDir = W(g(`${s}Foot`)).sub(W(g(`${s}Leg`))).normalize();
          const toes = v3(l.cross.toes); toes.sub(shinDir.clone().multiplyScalar(toes.dot(shinDir))).normalize();
          toes.addScaledVector(shinDir, FOOT_FLEX).normalize();
          // sole faces across the body, toward the knee it rests on (and a little toward the room); sets the foot's roll too
          const sole = new Vector3(l.cross.onto === 'Right' ? -1 : 1, 0, 0.3); sole.sub(toes.clone().multiplyScalar(sole.dot(toes)));
          if (footFrame[s]) orientHand(g(`${s}Foot`), footFrame[s]!, toes, sole); else aim(g(`${s}Foot`), g(`${s}ToeBase`), toes);
          ctx.up[s] = W(g(`${s}UpLeg`)); ctx.knee[s] = W(g(`${s}Leg`));
          continue;
        }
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
      for (const s of ['Left', 'Right']) ctx.sh[s] = W(g(`${s}Arm`));
      const ht: Record<string, Vector3> = {};
      for (const [s, l] of [['Left', def.L], ['Right', def.R]] as const) {
        ht[s] = l.hand(ctx); solveArm(g, lens.current[s], s, ht[s], v3(l.pole));
        const fr = handFrame[s];
        if (l.palm && fr) orientHand(g(`${s}Hand`), fr, v3(l.palm.f), v3(l.palm.n));
      }
      handT.current.push({ Left: ht.Left, pole: v3(def.L.pole) });
      return capture();
    });

    poses.current = baked;
    poseIdx.current = 0;
    for (const n of BONES) { cur.current[n] = baked[0][n].clone(); from.current[n] = baked[0][n].clone(); g(n).quaternion.copy(baked[0][n]); }
    sync();
    // with the drop, the hose waits on the table (it can't follow him from the sky); he picks it up once he has landed
    if (POSES[0].hose && intro.current.skip) Object.assign(arm.current, { phase: 'hold', holdStart: -9, ikW: 1, gripR: 1, init: false, startHeld: true }), (hold.w = 1);
  }, [model]);

  const handT = useRef<{ Left: Vector3; pole: Vector3 }[]>([]);
  const handBind = useRef<Record<string, Quaternion>>({});
  const handFrameRef = useRef<Record<string, { f: Vector3; n: Vector3 } | undefined>>({});
  const tmp = useMemo(() => new Quaternion(), []);
  const hq = useMemo(() => new Quaternion(), []);
  const pq = useMemo(() => new Quaternion(), []);
  const lq = useMemo(() => new Quaternion(), []);
  const mouth = useMemo(() => new Vector3(), []);
  const goal = useMemo(() => new Vector3(), []);
  const ctxRef = useMemo<Ctx>(() => ({ up: { Left: new Vector3(), Right: new Vector3() }, knee: { Left: new Vector3(), Right: new Vector3() }, sh: { Left: new Vector3(), Right: new Vector3() } }), []);
  const BASE = useMemo(() => new Vector3(-0.1, 0, 0.05), []);

  useFrame(({ clock, pointer }, dt) => {
    const t = clock.elapsedTime;
    const d = MathUtils.damp;

    // ---- entrance
    const I = intro.current;
    let dropY = 0;
    if (!I.done) {
      const st = usePortfolioStore.getState();
      if (I.start < 0 && st.sceneReady && !st.viewTransition) I.start = t + (I.skip ? 0 : INTRO_DELAY);
      const k = I.start < 0 ? -1 : t - I.start;
      model.visible = k >= 0;
      const ringMat = ring.current?.material as MeshStandardMaterial | undefined;
      if (k >= 0 && I.skip) I.done = true;
      else if (k < 0) dropY = FALL_H;
      else if (k < FALL_T) {
        const p = k / FALL_T;
        dropY = FALL_H * (1 - p * p); // gravity: slow at the top, fastest at the cushion
        const sy = 1 + 0.07 * p; // stretched by the speed
        model.scale.set(AVATAR_SCALE / Math.sqrt(sy), AVATAR_SCALE * sy, AVATAR_SCALE / Math.sqrt(sy));
        if (root.current) root.current.rotation.y = 0.9 * Math.pow(1 - p, 2); // a lazy quarter turn that settles as he lands
      } else {
        const tau = k - FALL_T;
        const e = Math.exp(-6 * tau);
        dropY = -0.075 * e * Math.sin(15 * tau); // sinks into the cushion, springs back
        const sy = 1 - 0.11 * e * Math.cos(13 * tau); // squash on impact, wobbling out
        model.scale.set(AVATAR_SCALE / Math.sqrt(sy), AVATAR_SCALE * sy, AVATAR_SCALE / Math.sqrt(sy));
        if (root.current) root.current.rotation.y = 0;
        if (ringMat) ringMat.emissiveIntensity = 1.5 + 7 * Math.exp(-4 * tau);
        if (shock.current) {
          const q = Math.min(1, tau / 0.9);
          shock.current.visible = q < 1;
          shock.current.scale.setScalar(0.35 + 2.4 * (1 - Math.pow(1 - q, 3)));
          (shock.current.material as MeshBasicMaterial).opacity = 0.85 * Math.pow(1 - q, 2);
        }
        if (tau > 1.3) {
          I.done = true;
          model.scale.setScalar(AVATAR_SCALE);
          if (ringMat) ringMat.emissiveIntensity = 1.5;
          if (shock.current) shock.current.visible = false;
        }
      }
    }
    if (root.current) root.current.position.y = dropY; // before the IK below reads the bones' world positions
    if (ring.current) ring.current.position.y = RUG_TOP + 0.01 - dropY; // the floor ring stays on the rug: it marks the landing spot
    const b = bones.current;
    const P = poses.current;
    const A = arm.current;
    const speaking = state === 'speaking' && streaming;
    const idle = state === 'idle';
    A.cough = d(A.cough, state === 'coughing' ? 1 : 0, 5, dt); // eases in and out, so a cough never starts or stops with a jolt
    A.coughArm = d(A.coughArm, state === 'coughing' ? 1 : 0, 2, dt); // the covering hand travels slowly: it may start far across the couch
    const cough = sm(A.cough) * Math.pow(Math.sin(t * 11), 2) * Math.min(1, 1 + Math.sin(t * 2.2)); // sin^2: smooth at both ends of every hack

    // ---- hose state machine. In a hose pose the mouthpiece lives in his right hand at chest height; otherwise it lies on the
    // table and he picks it up for a drag / while talking and puts it back once he is idle. Switching to a pose without the
    // hose (or a click to the T / horns poses) puts it down first.
    const keep = !!POSES[poseIdx.current].hose && A.pending < 0;
    const startedDrag = state === 'inhaling' && A.prevState !== 'inhaling';
    A.prevState = state;
    if (A.phase === 'rest' && I.done && state !== 'coughing' && (!idle || (keep && !trans.current.active))) { A.phase = 'toHose'; A.t0 = t; }
    if (A.phase === 'toHose' && t - A.t0 > 1.2) { A.phase = 'hold'; A.holdStart = t; A.dragUntil = state === 'inhaling' ? t + 1.3 : 0; }
    if (A.phase === 'hold' && startedDrag && t - A.holdStart > 0.1) A.dragUntil = t + 0.65 + 1.2; // lift (0.65 s) + hold at the lips (1.2 s)
    if (A.phase === 'hold' && idle && !keep && t > A.dragUntil && t - A.holdStart > 0.5) { A.phase = 'toTable'; A.t0 = t; }
    if (A.phase === 'toTable' && !idle && state !== 'coughing') { A.phase = 'hold'; A.dragUntil = state === 'inhaling' ? t + 1.1 : 0; A.holdStart = t; }
    if (A.phase === 'toTable' && t - A.t0 > 1.5) A.phase = 'rest';
    const busy = (A.phase !== 'rest' && !(keep && idle && t > A.dragUntil)) || state === 'coughing';

    // ---- pose sequencing: drift into a new seated pose every 8-11 s (not while smoking / coughing)
    if (P) {
      const tr = trans.current;
      const calm = A.lean < 0.01 && A.coughArm < 0.01 && idle;
      const handsFree = A.phase === 'rest' && A.ikW < 0.01;
      const handAtChest = A.phase === 'hold' && A.seg.id === 'chest' && t > A.dragUntil && t - A.seg.t0 > A.seg.dur;
      if (calm && !tr.active && A.pending < 0 && (t > nextSwitch.current || switchNow.current)) {
        let n = poseIdx.current;
        if (switchNow.current) n = (n + 1) % P.length; // a click moves him on to the next pose (T and horns included)
        else while (n === poseIdx.current) n = AUTO[Math.floor(Math.random() * AUTO.length)];
        switchNow.current = false;
        A.pending = n; // carried out below, once the hose is where the new pose needs it
        nextSwitch.current = t + 7 + Math.random() * 4;
      }
      // a hose pose can be entered with the hose in hand; any other pose waits until it is back on the table
      if (A.pending >= 0 && !tr.active && calm && (handsFree || (POSES[A.pending].hose && handAtChest))) {
        const n = A.pending; A.pending = -1;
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
      ctxRef.sh.Left.copy(W(g('LeftArm'))); ctxRef.sh.Right.copy(W(g('RightArm')));
      const def = POSES[poseIdx.current];
      const restHand = def.R.hand(ctxRef);
      const chestHand = chestHold(ctxRef);
      const shoulder = W(g('RightArm'));

      // where is the right hand headed? One eased, deliberate move per target (no chasing, no overshoot).
      const prog = A.phase === 'toHose' ? (t - A.t0) / 1.2 : A.phase === 'toTable' ? (t - A.t0) / 1.5 : 1;
      const tableWrist = HOSE_REST_WORLD.clone().add(new Vector3(0.06, 0.1, 0.1));
      mouth.copy(mouthPrev.current); // planning uses last frame's mouth; the exact one is re-read after the head is posed
      // the hose arrives from the shisha side: the hand grips it just behind the mouthpiece, on that same line
      const hoseDir = HOSE_REST_WORLD.clone().sub(mouth); hoseDir.y *= 0.35; hoseDir.normalize();
      const mouthWrist = mouth.clone().addScaledVector(hoseDir, 0.2).add(new Vector3(0, -0.02, 0));
      const wantId: HandTarget = A.phase === 'rest' ? 'rest' : A.phase === 'hold' ? (t < A.dragUntil ? 'mouth' : 'chest') : 'table';
      if (!A.init) { const st = A.startHeld ? chestHand : restHand; A.tgt.copy(st); A.seg = { id: A.startHeld ? 'chest' : 'rest', from: st.clone(), t0: -9, dur: 1 }; A.init = true; }
      if (wantId !== A.seg.id) {
        const dur = wantId === 'mouth' ? (A.seg.id === 'chest' ? 0.65 : 1.0) : wantId === 'chest' ? 0.9 : 1.1; // chest -> lips is a short 15 cm lift
        A.seg = { id: wantId, from: A.seg.id === 'rest' && A.ikW < 0.5 ? W(g('RightHand')) : A.tgt.clone(), t0: t, dur };
      }
      const goalLive = wantId === 'rest' ? restHand : wantId === 'table' ? tableWrist : wantId === 'mouth' ? mouthWrist : chestHand;
      const kSeg = MathUtils.clamp((t - A.seg.t0) / A.seg.dur, 0, 1);
      A.tgt.copy(A.seg.from).lerp(goalLive, smoother(kSeg));
      A.tgt.y += Math.sin(Math.PI * kSeg) * (A.seg.id === 'mouth' || A.seg.id === 'chest' ? 0.012 : 0.05); // gentle arc so the hand doesn't slide through the body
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
      const leanGoal = wantId === 'table' ? 1 : wantId === 'mouth' ? 0.05 : 0;
      A.lean = d(A.lean, leanGoal, 2.4, dt);
      const dv = new Vector3(TABLE_DIR.x, 0, TABLE_DIR.z);

      // ---- spine: breathing + cough + reach lean (world-space tilt toward the target)
      // rock pose: horns form as the hands arrive; headbang only while he is free (not smoking/coughing)
      const trc = trans.current, arrived = !trc.active || (t - trc.t0) / trc.dur > 0.6;
      A.horns = d(A.horns, def.horns && !busy && arrived ? 1 : 0, 6, dt);
      A.bang = d(A.bang, def.headbang && !busy && arrived ? 1 : 0, 3, dt);
      const beat = Math.sin(t * 7.5); // ~1.2 nods a second: a steady headbang
      A.talk = d(A.talk, speaking ? 1 : 0, 2.5, dt);
      const breath = Math.sin(t * Math.PI * 0.8); // 0.4 Hz
      g('Spine').quaternion.copy(spineRest.current).multiply(tmp.setFromAxisAngle(AX, breath * 0.014 + cough * 0.28 + beat * 0.05 * A.bang + A.talk * (0.025 + Math.sin(t * 0.9) * 0.012)));
      if (b.Spine2) b.Spine2.quaternion.copy(spine2Rest.current).multiply(tmp.setFromAxisAngle(AX, breath * 0.012)); // the chest rises a little more than the belly
      if (A.lean > 0.002) {
        const D = dv.clone().normalize();
        const axis = new Vector3(D.z, 0, -D.x);
        lq.setFromAxisAngle(axis, A.lean * 0.5);
        g('Spine').parent!.updateWorldMatrix(true, false);
        g('Spine').parent!.getWorldQuaternion(pq);
        g('Spine').quaternion.premultiply(tmp.copy(pq).invert().multiply(lq).multiply(pq));
        if (root.current) root.current.position.set(BASE.x + D.x * A.lean * 0.1, dropY, BASE.z + D.z * A.lean * 0.1);
      } else if (root.current) root.current.position.set(BASE.x, dropY, BASE.z);

      // ---- head: pose look-direction + organic sway, eased
      // gaze: drifts slowly toward the visitor's pointer (only while he is free to look around)
      const free = !busy && !speaking && A.bang < 0.05 ? 1 : 0;
      A.gaze.x = d(A.gaze.x, -pointer.y * 0.07 * free, 1.2, dt); A.gaze.y = d(A.gaze.y, pointer.x * 0.16 * free, 1.2, dt);
      const nod = speaking ? Math.max(0, Math.sin(t * 3.3)) * 0.06 + Math.sin(t * 1.1) * 0.02 : 0; // unhurried conversational nods
      const tx = def.headX - A.lean * 0.2 + (beat * 0.22 + 0.06) * A.bang + A.gaze.x + (state === 'coughing' ? 0.1 + cough * 0.55 : A.mouthW > 0.05 ? -0.105 * A.mouthW : nod); // ~6 deg back on a drag
      const ty = (busy || speaking ? 0 : def.headY) + A.gaze.y;
      head.current.x = A.bang > 0.01 ? MathUtils.lerp(d(head.current.x, tx, 2.2, dt), tx, A.bang) : d(head.current.x, tx, 2.2, dt); // the nod must not be smoothed away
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
        if (handBind.current.Right) g('RightHand').quaternion.slerp(handBind.current.Right, sm(A.ikW)); // hose hand: original wrist set-up (before the palm-to-mouth pass reads it)
        const q0a = g('RightArm').quaternion.clone(), q0f = g('RightForeArm').quaternion.clone();
        // elbow flares away from the torso axis (out to the side and a little forward), so the upper arm never tucks into the chest
        const sp = W(g('Spine')), hd = W(g('Head')); hd.lerp(sp, 0.45);
        const axv = hd.clone().sub(sp), sh0 = W(g('RightArm'));
        const ax0 = sp.clone().addScaledVector(axv, MathUtils.clamp(sh0.clone().sub(sp).dot(axv) / axv.lengthSq(), 0, 1));
        const out = sh0.clone().sub(ax0).setY(0); if (out.lengthSq() < 1e-6) out.set(-1, 0, 0);
        // reaching to the table the elbow flares out; holding at the chest / lips it hangs down by the ribs
        A.tuck = d(A.tuck, A.seg.id === 'chest' || A.seg.id === 'mouth' ? 1 : 0, 4, dt);
        out.normalize();
        const pole = out.clone().add(new Vector3(0, -0.6, 0.45)).lerp(out.clone().multiplyScalar(0.45).add(new Vector3(0, -1, 0.45)), A.tuck);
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
        if (handBind.current.Left) g('LeftHand').quaternion.slerp(handBind.current.Left, sm(A.coughArm));
      }

      // ---- free left hand talks while he speaks: lifts off its rest a little, palm turning up, small unhurried wrist moves
      if (A.talk > 0.01 && def.gesture && A.coughArm < 0.01 && handT.current[poseIdx.current]) {
        const ht = handT.current[poseIdx.current], w = sm(A.talk);
        const q0a = g('LeftArm').quaternion.clone(), q0f = g('LeftForeArm').quaternion.clone(), q0h = g('LeftHand').quaternion.clone();
        const lift = new Vector3(-0.03 + Math.sin(t * 1.3) * 0.025, 0.1 + Math.sin(t * 2.1) * 0.03, 0.12 + Math.sin(t * 1.7 + 1) * 0.03);
        solveArm(g, lens.current.Left, 'Left', ht.Left.clone().add(lift), ht.pole, true);
        const fr = handFrameRef.current.Left;
        if (fr) orientHand(g('LeftHand'), fr, new Vector3(0.35, 0.15 + Math.sin(t * 2.4) * 0.15, 1), new Vector3(-0.35 + Math.sin(t * 1.9) * 0.2, 0.9, -0.1));
        const qa = g('LeftArm').quaternion.clone(), qf = g('LeftForeArm').quaternion.clone(), qh = g('LeftHand').quaternion.clone();
        g('LeftArm').quaternion.slerpQuaternions(q0a, qa, w); g('LeftForeArm').quaternion.slerpQuaternions(q0f, qf, w); g('LeftHand').quaternion.slerpQuaternions(q0h, qh, w);
      }

      // ---- fingers: relaxed curl, closing around the hose; left hand makes a loose fist for the cough
      const gripGoal = A.phase === 'hold' ? 1 : A.phase === 'toHose' ? (prog > 0.6 ? 1 : 0) : A.phase === 'toTable' ? (prog > 0.88 ? 0 : 1) : 0;
      A.gripR = d(A.gripR, gripGoal, 9, dt);
      for (const f of fingers.current) {
        const w = f.side === 'Right' ? A.gripR : A.coughArm * 0.75;
        const r = MathUtils.lerp(RELAX[f.finger][f.j - 1], HORNS[f.finger][f.j - 1], A.horns), gr = GRIP[f.finger][f.j - 1];
        const idleMove = Math.sin(t * 0.8 + f.j + (f.side === 'Left' ? 1 : 0) * 2 + FINGERS.indexOf(f.finger as typeof FINGERS[number])) * 0.03 * (1 - w);
        f.bone.quaternion.copy(f.bind).multiply(tmp.setFromAxisAngle(f.axis, MathUtils.lerp(r, gr, w) + idleMove));
      }

      // ---- publish the palm position and how much the hose is in the hand
      g('RightHand').updateWorldMatrix(true, false);
      gripWorld.copy(g('RightHand').localToWorld(new Vector3(0, 0.07, 0.015)));
      const holdGoal = A.phase === 'hold' ? 1 : A.phase === 'toTable' ? (prog > 0.9 ? 0 : 1) : 0;
      hold.w = d(hold.w, holdGoal, A.phase === 'toTable' ? 7 : 14, dt);
      hold.m = A.mouthW;
      hoseSync.fn?.(); // rebuild the hose now, against this frame's palm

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
        onClick={(e: ThreeEvent<MouseEvent>) => { if (!fromCanvas(e)) return; e.stopPropagation(); const s = usePortfolioStore.getState(); if (s.cameraTarget !== 'lounge') s.resetView(); else switchNow.current = true; }} // zoomed in: clicking him goes back to the lounge
        onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHovered(true); }}
        onPointerOut={() => setHovered(false)}
      />
      <mesh ref={ring} position={[0, RUG_TOP + 0.01, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.6, 0.012, 8, 48]} /><meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.5} />
      </mesh>
      {/* landing shockwave across the rug (entrance only) */}
      <mesh ref={shock} visible={false} position={[0, RUG_TOP + 0.015, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.62, 64]} />
        <meshBasicMaterial color="#7dd3fc" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <Tier min="high"><pointLight ref={glow} position={[-0.1, 1.4, 0.5]} color="#ffb347" distance={2} intensity={0.5} /></Tier>
      <group ref={emitter} position={[0, 1.38, 0.12]}>
        <Smoke mode="exhale" count={70} drift={[0, 0.45, 0.95]} size={0.15} spread={0.12} rate={1.0} peak={0.8} />
        <Smoke mode="exhale" count={34} drift={[0.08, 0.7, 0.5]} size={0.12} spread={0.1} rate={0.8} peak={0.6} />
      </group>
    </group>
  );
}

useGLTF.preload(AVATAR_URL, DRACO);
