'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { CanvasTexture, Group, RepeatWrapping, SRGBColorSpace } from 'three';
import { PERCHES, TREE_POS } from './catWorld';

/** Sisal rope: tight horizontal windings. */
function useSisal() {
  return useMemo(() => {
    const c = document.createElement('canvas'); c.width = 32; c.height = 64;
    const g = c.getContext('2d')!;
    for (let y = 0; y < 64; y += 4) {
      g.fillStyle = '#c4a36a'; g.fillRect(0, y, 32, 4);
      g.fillStyle = '#8f7448'; g.fillRect(0, y + 3, 32, 1);
      g.fillStyle = '#d9bc85'; g.fillRect(0, y + 1, 32, 1);
    }
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(1, 6);
    return t;
  }, []);
}

const CARPET = '#3d4656', CARPET_TOP = '#4a5568';

/**
 * The cats' play station beside the couch: a carpeted base, two sisal posts, a mid platform with a dangling pom-pom and a
 * lounger bed on top. Under 1 m so it never hides the monitors from the lounge camera. Perch heights match PERCHES.
 */
export default function CatTree() {
  const sisal = useSisal();
  const pom = useRef<Group>(null);
  const [tx, , tz] = TREE_POS;
  const mid = PERCHES.treeMid.pos, top = PERCHES.treeTop.pos;
  const rel = (p: number[]) => [p[0] - tx, p[1], p[2] - tz] as [number, number, number];
  const m = rel(mid), tp = rel(top);
  useFrame(({ clock }) => {
    if (pom.current) { const t = clock.elapsedTime; pom.current.rotation.z = Math.sin(t * 1.9) * 0.22; pom.current.rotation.x = Math.sin(t * 1.3 + 1) * 0.12; }
  });

  return (
    <group name="CatTree" position={TREE_POS}>
      {/* base */}
      <RoundedBox args={[0.56, 0.05, 0.58]} radius={0.015} position={[0, 0.025, 0]} castShadow receiveShadow><meshStandardMaterial color={CARPET} roughness={1} /></RoundedBox>
      {/* posts */}
      <mesh position={[0.13, 0.45, -0.1]} castShadow><cylinderGeometry args={[0.045, 0.045, 0.86, 16]} /><meshStandardMaterial map={sisal} roughness={1} /></mesh>
      <mesh position={[-0.16, 0.24, 0.16]} castShadow><cylinderGeometry args={[0.04, 0.04, 0.4, 16]} /><meshStandardMaterial map={sisal} roughness={1} /></mesh>
      {/* mid platform */}
      <RoundedBox args={[0.36, 0.035, 0.32]} radius={0.012} position={[m[0], m[1] - 0.02, m[2]]} castShadow receiveShadow><meshStandardMaterial color={CARPET_TOP} roughness={1} /></RoundedBox>
      {/* top lounger: a platform with a soft rim */}
      <RoundedBox args={[0.42, 0.035, 0.38]} radius={0.012} position={[tp[0], tp[1] - 0.02, tp[2]]} castShadow receiveShadow><meshStandardMaterial color={CARPET_TOP} roughness={1} /></RoundedBox>
      <mesh position={[tp[0], tp[1] + 0.01, tp[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.88, 1]} castShadow>
        <torusGeometry args={[0.17, 0.028, 10, 28]} /><meshStandardMaterial color="#5b6577" roughness={1} />
      </mesh>
      {/* pom-pom on an elastic string under the mid platform */}
      <group ref={pom} position={[m[0] - 0.12, m[1] - 0.04, m[2] + 0.12]}>
        <mesh position={[0, -0.09, 0]}><cylinderGeometry args={[0.002, 0.002, 0.18, 4]} /><meshBasicMaterial color="#e5e7eb" /></mesh>
        <mesh position={[0, -0.19, 0]} castShadow><sphereGeometry args={[0.03, 12, 10]} /><meshStandardMaterial color="#f472b6" roughness={1} emissive="#f472b6" emissiveIntensity={0.15} /></mesh>
      </group>
      {/* a scratch pad leaning on the base */}
      <mesh position={[0.2, 0.06, 0.25]} rotation={[0, 0.2, 0]} castShadow><boxGeometry args={[0.14, 0.02, 0.1]} /><meshStandardMaterial map={sisal} roughness={1} /></mesh>
    </group>
  );
}
