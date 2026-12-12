'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group } from 'three';
import Cat from './Cat';
import CatTree from './CatTree';
import { CATS, CatBrain, stepToy, type World } from './catWorld';
import { useTexture } from '@react-three/drei';
import { coatUrls } from './Cat';

CATS.forEach((c) => useTexture.preload(coatUrls(c.id)));

/** Where each cat is when the page opens. */
const STARTS = [
  { perch: 'backL', mode: 'loaf', pose: 'loaf', secs: 14, yaw: Math.PI / 2 },
  { perch: 'seatR', mode: 'loaf', pose: 'loaf', secs: 10, yaw: -0.25 },
  { node: 'C3', mode: 'sit', pose: 'sit', secs: 3, yaw: Math.PI + 0.3 },
  { perch: 'treeTop', mode: 'groom', pose: 'sit', secs: 4, yaw: Math.PI - 0.5 },
] as const;

/** Your four cats, their tree and their yarn ball. */
export default function Cats() {
  const world = useMemo(() => {
    const w: World = { cats: [], toy: { pos: [0.75, 2.45], vel: [0, 0], owner: null }, perchTaken: {}, rand: Math.random };
    w.cats = CATS.map((c, i) => new CatBrain(c, { ...STARTS[i] }, w));
    return w;
  }, []);
  const ball = useRef<Group>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05); // a backgrounded tab must not teleport them
    for (const c of world.cats) c.update(dt);
    const [px, pz] = world.toy.pos;
    if (stepToy(world.toy, dt) && world.toy.owner) world.toy.owner.ballSettled();
    if (ball.current) {
      const [x, z] = world.toy.pos;
      ball.current.position.set(x, 0.045, z);
      // roll: rotate around the axis perpendicular to the motion
      const dx = x - px, dz = z - pz;
      ball.current.rotation.x += dz / 0.045; ball.current.rotation.z -= dx / 0.045;
    }
  });

  return (
    <group name="Cats">
      <CatTree />
      {world.cats.map((b) => <Cat key={b.coat.id} brain={b} />)}
      <group ref={ball}>
        <mesh castShadow><sphereGeometry args={[0.045, 16, 12]} /><meshStandardMaterial color="#e2557b" roughness={1} /></mesh>
        {[0, 1.1, 2.2].map((r) => <mesh key={r} rotation={[r, r * 0.7, 0]}><torusGeometry args={[0.045, 0.004, 6, 24]} /><meshStandardMaterial color="#f9a8c0" roughness={1} /></mesh>)}
      </group>
    </group>
  );
}
