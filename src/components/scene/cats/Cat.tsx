'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useGLTF, useTexture } from '@react-three/drei';
import { Group, MathUtils, MeshStandardMaterial, SRGBColorSpace, SkinnedMesh, type Texture } from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import StableHtml from '../models/StableHtml';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import type { CatBrain, CatCoat } from './catWorld';
import { bakeCoat, reshape } from './catSkin';
import { AX, CatRig } from './catRig';
import { DRACO } from '../draco';

/**
 * Model: "Cat" by photon (Professor_E12) on Sketchfab, from Sumpitueslag, CC BY 4.0
 * (https://sketchfab.com/3d-models/cat-by-sumpitueslag-93ea9cf8b1ea4f74ad5ee47447f336f1). Recoloured and reshaped per cat.
 */
export const CAT_URL = '/models/cat.glb';
useGLTF.preload(CAT_URL, DRACO);

const MEOW = { en: 'Meow!', ro: 'Miau!' };
/** Which texture each of the model's meshes uses. */
const KIND: Record<string, 'body' | 'head' | 'fur'> = { Object_7: 'body', Object_8: 'head', Object_9: 'fur' };

/**
 * Each coat's repainted textures are baked ahead of time into public/models/cats/<coat>-<body|head|fur>.webp: painting
 * them in the browser cost 1-2 s of frozen main thread at load (far more on a weak CPU). To re-bake after changing a coat
 * or catSkin.ts, open the dev server with ?bake-cats (paints live, exposes globalThis.__bakedCats) and save each canvas.
 */
const BAKE_LIVE = process.env.NODE_ENV === 'development' && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('bake-cats');
const baked = new Map<string, Texture>();
if (BAKE_LIVE) (globalThis as unknown as { __bakedCats: unknown }).__bakedCats = baked;
export const coatUrls = (id: string) => (['body', 'head', 'fur'] as const).map((k) => `/models/cats/${id}-${k}.webp`);

/** A copy of the model with this cat's coat and build. */
function useCatModel(coat: CatCoat) {
  const { scene } = useGLTF(CAT_URL, DRACO);
  const [bodyTex, headTex, furTex] = useTexture(coatUrls(coat.id)) as Texture[];
  const model = useMemo(() => {
    const pre = { body: bodyTex, head: headTex, fur: furTex };
    const root = cloneSkinned(scene) as Group;
    const owned: { dispose(): void }[] = [];
    root.traverse((o) => {
      const m = o as SkinnedMesh;
      if (!m.isMesh) return;
      const kind = KIND[m.name];
      const src = m.material as MeshStandardMaterial;
      const jointNames = m.skeleton?.bones.map((b) => b.name) ?? [];
      const key = `${coat.id}:${kind}`;
      if (BAKE_LIVE && kind && src.map && !baked.has(key)) {
        baked.set(key, bakeCoat({ image: src.map.image as HTMLImageElement, geo: m.geometry, jointNames, coat, kind }));
      }
      const mat = src.clone() as MeshStandardMaterial;
      if (kind) {
        const tex = BAKE_LIVE ? baked.get(key)! : pre[kind];
        tex.flipY = false; // glTF texture convention
        tex.colorSpace = SRGBColorSpace;
        tex.anisotropy = 4;
        mat.map = tex;
      }
      if (kind !== 'fur') { mat.roughness = 0.85; mat.transparent = false; }
      m.material = mat;
      m.geometry = reshape(m.geometry.clone(), jointNames, coat.girth);
      m.castShadow = kind !== 'fur';
      m.receiveShadow = true;
      m.frustumCulled = false;
      owned.push(mat, m.geometry);
    });
    return { root, rig: new CatRig(root), dispose: () => owned.forEach((x) => x.dispose()) };
  }, [scene, coat, bodyTex, headTex, furTex]);
  useEffect(() => model.dispose, [model]);
  return model;
}

/** Pose weights, eased towards what the brain wants so every change of pose blends. */
type W = { sit: number; loaf: number; crouch: number; groom: number; meow: number; stretch: number; tailUp: number; curl: number; yaw: number; look: number };

/** One cat: the model, posed every frame from its brain (position, heading, pose, gait). Click it and it meows. */
export default function Cat({ brain }: { brain: CatBrain }) {
  const coat = brain.coat;
  const { root: model, rig } = useCatModel(coat);
  const locale = usePortfolioStore((s) => s.locale);
  const camera = useThree((s) => s.camera);
  const clock = useThree((s) => s.clock);
  const [meowing, setMeowing] = useState(false);
  const root = useRef<Group>(null), body = useRef<Group>(null);
  const w = useRef<W>({ sit: 0, loaf: 0, crouch: 0, groom: 0, meow: 0, stretch: 0, tailUp: 0.3, curl: 0, yaw: 0, look: 0 });

  useFrame(({ clock: c }, dt) => {
    const t = c.elapsedTime, b = brain, cur = w.current;
    if (!root.current || !body.current) return;
    if (meowing !== b.meowUntil > t) setMeowing(b.meowUntil > t);

    const ease = (k: keyof W, to: number, rate = 5) => { cur[k] += (to - cur[k]) * Math.min(1, dt * rate); };
    ease('sit', b.pose === 'sit' ? 1 : 0, 4);
    ease('loaf', b.pose === 'loaf' ? 1 : 0, 3);
    ease('crouch', b.pose === 'crouch' ? 1 : 0, 7);
    ease('groom', b.mode === 'groom' ? 1 : 0, 4);
    ease('meow', b.mode === 'meow' ? 1 : 0, 10);
    ease('stretch', b.mode === 'stretch' ? 1 : 0, 3);
    ease('tailUp', b.mode === 'walk' ? 1 : b.mode === 'jump' || b.mode === 'meow' ? 0.6 : b.pose === 'stand' ? 0.35 : 0, 3);
    ease('curl', b.pose === 'sit' || b.pose === 'loaf' ? 1 : 0, 2);

    root.current.position.set(b.x, b.y, b.z);
    root.current.rotation.y = b.yaw;

    const walk = b.mode === 'walk' ? Math.min(1, b.speed / 0.3) : 0;
    const run = b.mode === 'walk' && b.speed > 0.6 ? 1 : 0;
    const jump = b.mode === 'jump' ? Math.sin(Math.PI * b.jumpT) : 0;
    const { sit, loaf, crouch, groom, meow, stretch } = cur;

    // whole body: sitting pitches it up around the hips; lying and crouching lower it
    const pitch = -0.62 * sit + (b.mode === 'jump' ? -0.45 * (1 - 2 * b.jumpT) : 0) + 0.18 * stretch;
    body.current.position.y = -0.135 * sit - 0.1 * loaf - 0.06 * crouch - 0.03 * stretch + walk * Math.abs(Math.sin(b.gait)) * 0.006;
    body.current.position.z = 0.03 * sit;
    body.current.rotation.z = crouch * Math.sin(t * 22) * 0.04; // the butt wiggle before a pounce

    rig.reset();
    rig.rot('Butt', AX.x, pitch);
    rig.rot('Back', AX.x, 0.08 * stretch - 0.06 * loaf);

    // legs. front: shoulder -> elbow ("Arm") -> paw; hind: thigh -> hock ("Leg") -> paw. Diagonal pairs move together.
    const legs = [
      { s: 'L', front: true, ph: 0 }, { s: 'R', front: true, ph: Math.PI },
      { s: 'L', front: false, ph: Math.PI }, { s: 'R', front: false, ph: 0 },
    ];
    for (const L of legs) {
      const phase = b.gait + L.ph;
      const swing = walk * Math.sin(phase) * (run ? 0.6 : 0.42);
      const lift = walk * Math.max(0, Math.cos(phase));
      if (L.front) {
        const grooming = L.s === 'R' ? groom : 0;
        rig.rot(`${L.s}_Shoulder`, AX.x, -pitch * (1 - loaf) - swing + 1.15 * loaf + 0.5 * crouch - 0.55 * stretch - 0.5 * jump - 1.5 * grooming);
        rig.rot(`${L.s}_Arm`, AX.x, 0.7 * lift - 1.95 * loaf - 0.9 * crouch + 0.2 * stretch + 2.1 * grooming + 0.15 * Math.sin(t * 8) * grooming);
        rig.rot(`${L.s}_FrontPaw`, AX.x, -0.5 * lift + 0.75 * loaf + 0.4 * crouch - 0.6 * grooming);
      } else {
        rig.rot(`${L.s}_Thigh`, AX.x, swing - 1.25 * sit - 1.1 * loaf - 0.65 * crouch + 0.55 * jump + 0.15 * stretch);
        rig.rot(`${L.s}_Leg`, AX.x, -0.55 * lift + 2.15 * sit + 2.0 * loaf + 1.15 * crouch - 0.3 * jump);
        rig.rot(`${L.s}_BackPaw`, AX.x, 0.3 * lift - 0.9 * sit - 0.85 * loaf - 0.5 * crouch);
        // tuck the hind legs in against the belly when lying
        rig.rot(`${L.s}_Thigh`, AX.z, (L.s === 'L' ? -1 : 1) * 0.12 * loaf);
      }
    }

    // head: kept level, looks around when resting, at the toy when stalking, at you when meowing, at the paw when grooming
    let yaw = Math.sin(t * 0.37 + coat.scale * 10) * 0.45 * (sit + loaf > 0.5 ? 1 : 0.25);
    let look = 0;
    if (b.mode === 'meow') {
      const a = Math.atan2(camera.position.x - b.x, camera.position.z - b.z) - b.yaw;
      yaw = MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.1, 1.1);
      look = -0.25;
    }
    if (b.mode === 'groom') { yaw = 0.35; look = 0.55 + Math.sin(t * 9) * 0.12; }
    if (b.mode === 'crouch') { yaw = 0; look = 0.2; }
    ease('yaw', yaw, 4); ease('look', look, 5);
    rig.rot('Neck', AX.x, -pitch * 0.75 + 0.25 * loaf + 0.2 * crouch + 0.2 * stretch);
    rig.rot('Neck', AX.y, cur.yaw * 0.6);
    rig.rot('Head', AX.y, cur.yaw * 0.4);
    rig.rot('Head', AX.x, cur.look);
    rig.rot('Mouth', AX.x, meow * (0.3 + 0.12 * Math.sin(t * 18)));

    // tail: hangs low when standing, up with a hooked tip when walking, wrapped round the body when resting
    const swish = Math.sin(t * (crouch > 0.5 ? 5 : 1.6) + coat.scale * 7);
    const side = coat.id === 'ginger' || coat.id === 'spotted' ? 1 : -1;
    rig.rot('Tail', AX.x, 1.9 * cur.tailUp - 0.35 * cur.curl);
    rig.rot('Tail', AX.y, swish * 0.25 * (1 - cur.curl) + side * 0.9 * cur.curl);
    rig.rot('Tail1', AX.x, -0.6 * cur.tailUp + 0.5 * cur.curl);
    rig.rot('Tail1', AX.y, swish * 0.3 + side * 0.9 * cur.curl);
    rig.rot('Tail2', AX.x, -0.7 * cur.tailUp + 0.3 * cur.curl);
    rig.rot('Tail2', AX.y, swish * 0.4 + side * 0.6 * cur.curl);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); brain.poke(clock.elapsedTime); };

  return (
    <group
      ref={root} name={`cat-${coat.id}`}
      onClick={onClick}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = ''; }}
    >
      <group scale={coat.scale}>
        <group ref={body}>
          <primitive object={model} />
        </group>
        {meowing && (
          <StableHtml position={[0, 0.42, 0.22]} center pointerEvents="none" zIndexRange={[5, 0]}>
            <div className="select-none whitespace-nowrap rounded-full border border-white/15 bg-[#0b0f19]/85 px-2.5 py-1 font-mono text-[11px] text-amber-200 shadow-lg">{MEOW[locale]}</div>
          </StableHtml>
        )}
      </group>
    </group>
  );
}
