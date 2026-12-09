import { CylinderGeometry, Mesh, MeshBasicMaterial } from 'three';

/**
 * Cheap stand-ins for what can hide a 3D HTML panel. drei's `occlude` raycasts these every frame, so they must be simple:
 * pointing it at the whole scene would also test every triangle of the skinned avatar (CPU skinning, ~4 ms a frame).
 * The object exists from the start (refs must never be null), and is parented under the avatar once that has loaded.
 */
export const avatarProxy = new Mesh(new CylinderGeometry(0.27, 0.27, 1.15, 10), new MeshBasicMaterial({ visible: false }));
avatarProxy.visible = false; // never drawn; raycasts ignore `visible`
export const avatarOccluder = { current: avatarProxy };
