import { Bone, Object3D, Quaternion, Vector3 } from 'three';

/** Model-space axes: the cat faces +z, +x is across the body, +y up. */
export const AX = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
const tmpQ = new Quaternion(), tmpV = new Vector3();

/**
 * Poses the model's skeleton. Every frame: reset() to the rest pose, then rot() bones about model-space axes (as they
 * are in the rest pose), so "swing the left shoulder forward" reads the same for every bone, whatever its own axes.
 * Children inherit their parents' rotations, as in any skeleton.
 */
export class CatRig {
  private bones = new Map<string, Bone>();
  private rest = new Map<Bone, Quaternion>();
  private toLocal = new Map<Bone, Quaternion>();

  constructor(root: Object3D) {
    root.updateMatrixWorld(true);
    const rootInv = root.getWorldQuaternion(new Quaternion()).invert();
    root.traverse((o) => {
      if (!(o as Bone).isBone) return;
      const b = o as Bone;
      // "L__FrontPaw_3" -> "L_FrontPaw"
      this.bones.set(b.name.replace(/_\d+$/, '').replace('__', '_'), b);
      this.rest.set(b, b.quaternion.clone());
      this.toLocal.set(b, rootInv.clone().multiply(b.getWorldQuaternion(new Quaternion())).invert());
    });
  }

  has(name: string) { return this.bones.has(name); }

  reset() { for (const [b, q] of this.rest) b.quaternion.copy(q); }

  rot(name: string, axis: Vector3, angle: number) {
    if (!angle) return;
    const b = this.bones.get(name);
    if (!b) return;
    tmpV.copy(axis).applyQuaternion(this.toLocal.get(b)!);
    b.quaternion.multiply(tmpQ.setFromAxisAngle(tmpV, angle));
  }
}
