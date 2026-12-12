'use client';
import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Box3, Vector3, type Mesh } from 'three';
import { DRACO } from '../draco';

const URL = '/models/monster_can.glb';
const CAN_HEIGHT = 0.168; // a 500 ml can is ~168 mm tall

/** A real-size energy-drink can whose base rests exactly on y = 0 of its parent (place it on any surface by giving that surface's height). */
export default function MonsterCan({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  const { scene } = useGLTF(URL, DRACO);
  const { model, s, off } = useMemo(() => {
    const m = scene.clone(true);
    m.updateMatrixWorld(true);
    m.traverse((o) => { if ((o as Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const box = new Box3().setFromObject(m);
    const size = box.getSize(new Vector3());
    const c = box.getCenter(new Vector3());
    const k = CAN_HEIGHT / size.y;
    return { model: m, s: k, off: new Vector3(-c.x * k, -box.min.y * k, -c.z * k) };
  }, [scene]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={model} scale={s} position={off} />
    </group>
  );
}

useGLTF.preload(URL, DRACO);
