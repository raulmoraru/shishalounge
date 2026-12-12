'use client';
// Raul's 2004-06 (RN12) Yamaha R1. Generated from a photo of the actual bike with TRELLIS (image-to-3D), then refined
// offline: baked to real size (2.06 m, nose +z, wheels on y=0), the gloves that lay on the pillion cowl pressed flat and
// repainted in the cowl's silver, creased smooth normals (the raw export has none, so it shaded flat), and a brighter
// texture with local contrast + sharpening for the panel lines. WebP + Draco, ~930 KB.
import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Mesh, MeshStandardMaterial } from 'three';
import { DRACO } from '../draco';

export const R1_URL = '/models/r1.glb';

export default function MotoR1() {
  const { scene } = useGLTF(R1_URL, DRACO);
  const bike = useMemo(() => {
    const s = scene.clone(true);
    s.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true;
      const mat = (m.material as MeshStandardMaterial).clone();
      mat.envMapIntensity = 1.6; // stronger reflections pick out the panel shapes on the satin paint
      mat.bumpMap = mat.map; mat.bumpScale = 1.2; // the photo texture doubles as a bump map: seams and edges catch the light
      m.material = mat;
    });
    return s;
  }, [scene]);
  return <primitive object={bike} />;
}

useGLTF.preload(R1_URL, DRACO);
