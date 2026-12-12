'use client';
// Hookah model: public/models/shisha.glb (5.03 units tall, Y-up, no textures/animations).
// Group origin = table top (world [-1.25, 0.55, 0.7]). The model is scaled to ~1 m and turned 180° so its
// hose fitting faces the avatar. The GLB's own hose + mouthpiece are hidden and replaced by an animated hose
// that follows the avatar's hand. Coals use a procedural ember shader; smoke is a sprite system (Smoke.tsx).
import StableHtml from './StableHtml';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles, useCursor, useGLTF } from '@react-three/drei';
import {
  CatmullRomCurve3, DoubleSide, LatheGeometry, MathUtils, Color, MeshPhysicalMaterial, MeshBasicMaterial, MeshStandardMaterial, Quaternion, TubeGeometry, Vector2, Vector3,
  type Group, type Mesh, type MeshPhysicalMaterial as Phys, type PointLight,
} from 'three';
import { fromCanvas } from './holdState';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { CV } from '@/data/cvData';
import Smoke from './Smoke';
import Tier from '../Tier';
import { HOSE_REST_LOCAL, HOSE_REST_WORLD, SHISHA_POS, gripWorld, hold, hoseSync, mouthWorld } from './holdState';
import { DRACO } from '../draco';

export const SHISHA_URL = '/models/shisha.glb';
const S = 0.2;
const PORT = new Vector3(0.071, 0.478, 0.03); // hose fitting on the shaft, group-local
const UP = new Vector3(0, 1, 0);
const COAL_COOL = new Color('#ff4500'), COAL_HOT = new Color('#ff9e00');

const HOSE_LEN = 1.55; // metres of hose between the port and the mouthpiece
const TABLE_R = 0.3; // side-table top radius (RoomEnvironment): the hose may only hang lower once it is past the edge
const SEAT_Y = 0.4 - SHISHA_POS.y; // couch cushion top, group-local: the lowest a sagging hose ever gets
const p1 = new Vector3(), p2 = new Vector3(), p3 = new Vector3(), toPort = new Vector3();

/**
 * Hose from the shaft port (point 0) to the mouthpiece (point 4). Points 1-3 are rebuilt every frame: 1 leaves the port
 * along its nozzle, 3 leaves the bottom of the fist (or lies flat on the table), and 2 hangs by gravity. The sag comes from
 * the slack (parabola: L ≈ d + 8s²/3d), so a hand that lifts the mouthpiece pulls the U tighter instead of moving a stick.
 */
function mkCurve(end: Vector3, held: number) {
  const d = PORT.distanceTo(end);
  const sag = Math.sqrt((3 * d * Math.max(0, HOSE_LEN - d)) / 8);
  toPort.copy(PORT).sub(end).setY(0).normalize();
  p1.set(PORT.x + 0.12, PORT.y - 0.03, PORT.z + 0.03);
  p3.copy(end).addScaledVector(toPort, MathUtils.lerp(0.12, 0.06, held)).add(new Vector3(0, -0.15 * held, 0));
  p2.copy(p1).lerp(p3, 0.5);
  const r = Math.hypot(p2.x, p2.z);
  const floor = MathUtils.lerp(0.03, SEAT_Y, MathUtils.smoothstep(r, TABLE_R - 0.06, TABLE_R + 0.06));
  p2.y = Math.max(floor, Math.min(p1.y, p3.y) - sag * 0.75);
  return new CatmullRomCurve3([PORT.clone(), p1.clone(), p2.clone(), p3.clone(), end.clone()], false, 'centripetal');
}

function useEmber() {
  return useMemo(() => {
    const uniforms = { uTime: { value: 0 }, uHeat: { value: 1 }, uHot: { value: 0 } };
    const m = new MeshStandardMaterial({ color: '#1a1512', roughness: 0.95, metalness: 0, emissive: '#ffffff', emissiveIntensity: 1 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uniforms.uTime;
      sh.uniforms.uHeat = uniforms.uHeat;
      sh.uniforms.uHot = uniforms.uHot;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vOP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec3 vOP; uniform float uTime; uniform float uHeat; uniform float uHot;
float h31(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float n1 = vn(vOP*18.0 + vec3(0.0, uTime*0.08, 0.0));
float n2 = vn(vOP*46.0 - vec3(uTime*0.15, 0.0, uTime*0.1));
float cracks = smoothstep(0.6, 0.92, n1*0.65 + n2*0.5);
float flick = 0.75 + 0.25*sin(uTime*7.0 + n1*12.0)*(0.5+0.5*sin(uTime*2.3 + n2*8.0));
vec3 emberCol = mix(vec3(0.5,0.04,0.0), mix(vec3(1.0,0.27,0.0), vec3(1.0,0.62,0.0), uHot), cracks); // #ff4500 -> #ff9e00 on a drag
totalEmissiveRadiance = (emberCol * cracks * flick * 2.0 + vec3(0.12,0.015,0.0)) * uHeat;
diffuseColor.rgb = mix(vec3(0.09,0.085,0.08), vec3(0.015,0.012,0.01), cracks);`);
    };
    m.customProgramCacheKey = () => 'ember-v2';
    return { material: m, uniforms };
  }, []);
}

export default function ShishaPlaceholder() {
  const { scene } = useGLTF(SHISHA_URL, DRACO);
  const root = useMemo(() => scene.clone(true), [scene]);
  const state = usePortfolioStore((s) => s.avatarState);
  const setTarget = usePortfolioStore((s) => s.setCameraTarget);
  const target = usePortfolioStore((s) => s.cameraTarget);
  const locale = usePortfolioStore((s) => s.locale);
  const [hover, setHover] = useState(false);
  useCursor(hover);

  const ember = useEmber();
  const glass = useMemo(
    () => new MeshPhysicalMaterial({ color: '#dfe9f5', transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0, side: DoubleSide, depthWrite: false, envMapIntensity: 1.6, clearcoat: 1 }),
    [],
  );
  const darkMetal = useMemo(() => new MeshStandardMaterial({ color: '#2a2d33', metalness: 0.9, roughness: 0.35 }), []);
  const hose = useMemo(() => new MeshStandardMaterial({ color: '#141414', roughness: 0.55, metalness: 0.1 }), []);
  const water = useRef<Mesh>(null);
  const waterGeo = useMemo(() => {
    const pts = [[0, 0.1], [0.72, 0.1], [0.84, 0.25], [0.75, 0.42], [0.6, 0.52], [0, 0.52]].map(([r, y]) => new Vector2(r, y));
    return new LatheGeometry(pts, 40);
  }, []);
  const surface = useMemo(() => {
    const uniforms = { uTime: { value: 0 }, uAmp: { value: 0.006 } };
    const m = new MeshPhysicalMaterial({ color: '#cfeaf5', transparent: true, opacity: 0.5, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.4, side: DoubleSide, depthWrite: false });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uniforms.uTime; sh.uniforms.uAmp = uniforms.uAmp;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
uniform float uTime; uniform float uAmp;
float wv(vec2 p){ return sin(p.x*9.0+uTime*1.7)*0.5 + sin(p.y*11.0-uTime*1.3)*0.35 + sin((p.x+p.y)*7.0+uTime*2.1)*0.25; }`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
{ vec2 q = position.xz; float e = 0.02;
  float dx = (wv(q+vec2(e,0.0))-wv(q-vec2(e,0.0)))/(2.0*e)*uAmp;
  float dz = (wv(q+vec2(0.0,e))-wv(q-vec2(0.0,e)))/(2.0*e)*uAmp;
  objectNormal = normalize(vec3(-dx, 1.0, -dz)); }`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed.y += wv(position.xz)*uAmp;`);
    };
    m.customProgramCacheKey = () => 'water-surface-v1';
    return { material: m, uniforms };
  }, []);
  const surfaceGeo = useMemo(() => new LatheGeometry(Array.from({ length: 16 }, (_, i) => new Vector2(i * 0.04, 0.52)), 48), []);
  const bubbles = useRef<(Mesh | null)[]>([]);
  const hoseMesh = useRef<Mesh>(null);
  const mouth = useRef<Mesh>(null);
  const coalLight = useRef<PointLight>(null);
  const group = useRef<Group>(null);
  const goal = useMemo(() => new Vector3(), []);
  const hoseEnd = useRef(HOSE_REST_LOCAL.clone());
  const hoseDrawn = useRef(new Vector3(9, 9, 9));
  const hoseGeo = useMemo(() => new TubeGeometry(mkCurve(HOSE_REST_LOCAL, 0), 48, 0.011, 8, false), []);
  const q = useMemo(() => new Quaternion(), []);

  useEffect(() => {
    root.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      const n = m.parent?.name ?? '';
      m.castShadow = true;
      m.receiveShadow = true;
      if (n.startsWith('Flask')) { m.material = glass; m.castShadow = false; }
      else if (n.startsWith('Rubber_pipe') || n.startsWith('Mouthpiece')) m.visible = false;
      else if (n.includes('001')) m.material = darkMetal;
      else if (n.startsWith('Coaloud')) m.material = ember.material;
    });
  }, [root, glass, darkMetal, ember]);

  // the hose lies on the table until the avatar's hand picks it up (hold.w 0 -> 1); then its tip IS the palm (no smoothing,
  // no lag): the avatar calls this right after it publishes the palm for the frame.
  const updateHose = () => {
    goal.copy(HOSE_REST_WORLD).lerp(gripWorld, hold.w).lerp(mouthWorld, hold.m);
    if (!group.current || !hoseMesh.current) return;
    group.current.updateWorldMatrix(true, false);
    group.current.worldToLocal(goal);
    if (goal.distanceTo(hoseDrawn.current) < 0.0015 && Math.abs(hold.w - heldDrawn.current) < 0.01) return;
    hoseEnd.current.copy(goal);
    const curve = mkCurve(hoseEnd.current, hold.w);
    hoseMesh.current.geometry.dispose();
    hoseMesh.current.geometry = new TubeGeometry(curve, 48, 0.011, 8, false);
    hoseDrawn.current.copy(goal); heldDrawn.current = hold.w;
    if (mouth.current) {
      const tan = curve.getTangent(1);
      mouth.current.quaternion.copy(q.setFromUnitVectors(UP, tan));
      mouth.current.position.copy(hoseEnd.current).addScaledVector(tan, 0.035);
    }
  };
  const heldDrawn = useRef(-1);
  useEffect(() => { hoseSync.fn = updateHose; return () => { if (hoseSync.fn === updateHose) hoseSync.fn = null; }; });

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const inhale = state === 'inhaling';
    ember.uniforms.uHot.value = MathUtils.damp(ember.uniforms.uHot.value, inhale ? 1 : 0, 3, dt);
    if (coalLight.current) coalLight.current.color.copy(COAL_COOL).lerp(COAL_HOT, ember.uniforms.uHot.value);
    ember.uniforms.uTime.value = t;
    ember.uniforms.uHeat.value = MathUtils.damp(ember.uniforms.uHeat.value, inhale ? 2.1 : 1, 4, dt);
    if (coalLight.current) coalLight.current.intensity = MathUtils.damp(coalLight.current.intensity, (inhale ? 3.2 : 1.1) * (0.9 + 0.1 * Math.sin(t * 9)), 6, dt);
    surface.uniforms.uTime.value = t;
    surface.uniforms.uAmp.value = MathUtils.damp(surface.uniforms.uAmp.value, inhale ? 0.05 : 0.008, 4, dt);
    if (water.current) {
      (water.current.material as Phys).emissiveIntensity = MathUtils.damp((water.current.material as Phys).emissiveIntensity, (hover ? 0.5 : 0.28) + (inhale ? 0.25 : 0), 5, dt);
    }
    bubbles.current.forEach((b, i) => {
      if (!b) return;
      const active = inhale || i < 3; // a few lazy bubbles at idle, a stream while inhaling
      const life = (t * (inhale ? 1.5 : 0.35) + i / 14) % 1;
      const wob = Math.sin(t * 5 + i * 2.3) * 0.02 * life;
      b.visible = active;
      b.position.set(0.06 * Math.sin(i * 2.1) + wob, 0.12 + life * 0.4, 0.0 + 0.06 * Math.cos(i * 2.1) + wob);
      b.scale.setScalar((0.5 + (i % 4) * 0.28) * (0.7 + life * 0.5));
      (b.material as MeshBasicMaterial).opacity = 0.65 * Math.min(1, (1 - life) * 4);
    });
    updateHose();
  });

  return (
    <group
      ref={group} name="shisha" position={SHISHA_POS.toArray()}
      onClick={(e) => { e.stopPropagation(); if (!fromCanvas(e)) return; const s = usePortfolioStore.getState(); if (s.cameraTarget === 'shisha') s.resetView(); else setTarget('shisha'); }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
      onPointerOut={() => setHover(false)}
    >
      <group rotation={[0, Math.PI, 0]} position={[0, 0, 0.0162]} scale={S}>
        <primitive object={root} />
        {/* water in the flask (model units); axis of the flask is z = 0.081 */}
        <mesh ref={water} position={[0, 0, 0.081]} geometry={waterGeo} raycast={() => null}>
          <meshPhysicalMaterial color="#8fcfe6" transparent opacity={0.3} emissive="#1d7a92" emissiveIntensity={0.28} roughness={0.05} metalness={0} ior={1.33} clearcoat={1} envMapIntensity={2} side={DoubleSide} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.003, 0.081]} geometry={surfaceGeo} material={surface.material} raycast={() => null} />
        <group position={[0, 0, 0.081]}>
          {Array.from({ length: 14 }).map((_, i) => (
            <mesh key={i} ref={(m) => { bubbles.current[i] = m; }} visible={false} raycast={() => null}>
              <sphereGeometry args={[0.03, 10, 10]} /><meshBasicMaterial color="#e8f6fb" transparent opacity={0.6} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>
      <pointLight ref={coalLight} position={[0, 1.12, 0]} color="#ff6a00" distance={2.2} intensity={1.1} />
      {/* points raycast with a ~1 m radius, which swallowed clicks all around the shisha: not clickable */}
      <Tier min="medium"><Sparkles count={6} scale={[0.12, 0.35, 0.12]} position={[0, 1.15, 0]} size={1.6} speed={0.7} color="#ff8a2a" opacity={0.8} raycast={() => null} /></Tier>
      <group position={[0, 1.02, 0]}>
        <Smoke mode="bowl" count={22} drift={[0.05, 0.9, 0.02]} size={0.14} spread={0.07} rate={0.16} peak={0.5} />
      </group>
      <mesh ref={hoseMesh} geometry={hoseGeo} material={hose} castShadow raycast={() => null} />
      <mesh ref={mouth} raycast={() => null} castShadow>
        <cylinderGeometry args={[0.011, 0.016, 0.07, 14]} /><meshStandardMaterial color="#b8bcc4" metalness={0.95} roughness={0.25} />
      </mesh>
      {/* Html stays mounted (toggling it mounts/unmounts a React root and throws removeChild errors) */}
      <StableHtml position={[0, 1.2, 0]} center style={{ pointerEvents: 'none' }}>
        <div className={`whitespace-nowrap rounded-full border border-white/10 bg-slate-950/80 px-3 py-1 text-xs text-amber-200 backdrop-blur-md transition-opacity ${hover || target === 'shisha' ? 'opacity-100' : 'opacity-0'}`}>{CV[locale].shishaSpecs}</div>
      </StableHtml>
    </group>
  );
}

useGLTF.preload(SHISHA_URL, DRACO);
