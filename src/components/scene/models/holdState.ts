// Shared (non-React) state between the avatar and the shisha so the hose can be picked up, held and put back.
import { Vector3 } from 'three';

export const SHISHA_POS = new Vector3(-1.25, 0.525, 0.7); // world position of the shisha group (on the side table)
/** Where the mouthpiece lies when nobody holds it: on the side table, toward the couch (shisha-local). */
export const HOSE_REST_LOCAL = new Vector3(0.25, 0.02, -0.12);
export const HOSE_REST_WORLD = SHISHA_POS.clone().add(HOSE_REST_LOCAL);
/** Palm centre of the avatar's right hand (world), written by the avatar every frame. */
export const gripWorld = new Vector3(-0.5, 0.7, 0.3);
/** Mouth position (world), written by the avatar every frame. */
export const mouthWorld = new Vector3(-0.2, 1.4, 0.25);
/** w: 0 = hose lies on the table, 1 = hose is in the hand. m: 1 = the mouthpiece tip is at his mouth. */
export const hold = { w: 0, m: 0 };
/** Set by the shisha: rebuilds the hose. The avatar calls it right after publishing the palm, so the tip never lags a frame. */
export const hoseSync: { fn: null | (() => void) } = { fn: null };

/** Clicks on HTML overlays (chat pills, buttons) must not also hit the 3D objects behind them. */
export const fromCanvas = (e: { nativeEvent?: Event }) => {
  const t = e.nativeEvent?.target as HTMLElement | null | undefined;
  return !t || t.tagName === 'CANVAS';
};
