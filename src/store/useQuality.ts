'use client';
import { create } from 'zustand';

/**
 * Graphics quality. `high`: everything. `medium`: smaller shadow map, fewer accent lights, no anti-aliasing.
 * `low` ("Lite"): no shadows, only the key lights, 30 fps cap, no glass blur in the HUD.
 *
 * The starting tier comes from a quick look at the device (GPU name, cores, memory, phone or not). While the scene runs,
 * a sustained low frame rate first lowers the resolution, then steps the tier down. The visitor can force Lite on or
 * off from the top bar; that choice is remembered.
 */
export type Quality = 'low' | 'medium' | 'high';
export type QualityMode = 'auto' | 'low' | 'high';

export interface DeviceInfo {
  webgl: boolean;
  /** CPU-rendered WebGL (SwiftShader, llvmpipe, Microsoft Basic Render): 3D would crawl, so the site opens in 2D. */
  software: boolean;
  tier: Quality;
  renderer: string;
}

const KEY = 'gfx-mode';
const RANK: Record<Quality, number> = { low: 0, medium: 1, high: 2 };

let cached: DeviceInfo | null = null;
export function detectDevice(): DeviceInfo {
  if (cached) return cached;
  if (typeof window === 'undefined') return { webgl: true, software: false, tier: 'high', renderer: '' };
  let renderer = '';
  let webgl = false;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (gl) {
      webgl = true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      renderer = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch { /* no WebGL */ }
  const r = renderer.toLowerCase();
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory ?? 8;
  const phone = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && window.innerWidth < 1024);
  const software = /swiftshader|llvmpipe|softpipe|software|basic render/.test(r);

  let tier: Quality = 'high';
  const weakGpu =
    /mali-[t4]|mali-g(31|51|52|57|68|71|72)\b|adreno.*\b[2-5]\d\d\b|powervr|sgx|gma|vivante|videocore/.test(r) ||
    // old Intel "HD Graphics" (not the later UHD / Iris), Atom-class GMA
    /(^|[^u])hd graphics|mesa dri intel/.test(r);
  const midGpu = /intel|uhd|iris|adreno|mali|apple gpu|radeon\(tm\) (r[2-7]|vega [3-8])\b/.test(r);
  if (software || weakGpu || cores <= 2 || mem <= 2 || nav.connection?.saveData) tier = 'low';
  else if (midGpu || phone || cores <= 4 || mem <= 4) tier = 'medium';
  // Apple Silicon Macs report "Apple M1/M2…" (Chrome) and are fine at high; iPhones/iPads are already `phone`.
  if (/apple m\d/.test(r) && !phone && tier === 'medium') tier = 'high';

  cached = { webgl, software, tier, renderer };
  return cached;
}

function readMode(): QualityMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const v = window.localStorage.getItem(KEY);
    return v === 'low' || v === 'high' ? v : 'auto';
  } catch { return 'auto'; }
}

interface QualityState {
  mode: QualityMode;
  /** The tier the scene renders at right now. */
  tier: Quality;
  /** Auto mode: the device guess, lowered by the frame-rate watchdog. */
  autoTier: Quality;
  init: () => void;
  setMode: (m: QualityMode) => void;
  /** Watchdog: the frame rate stayed low at the lowest resolution. Only acts in auto mode. */
  degrade: () => boolean;
}

let inited = false;
const tierFor = (mode: QualityMode, autoTier: Quality): Quality => (mode === 'auto' ? autoTier : mode);

export const useQuality = create<QualityState>()((set, get) => ({
  mode: 'auto',
  tier: 'high',
  autoTier: 'high',
  init: () => {
    if (inited) return;
    inited = true;
    const mode = readMode();
    const autoTier = detectDevice().tier;
    set({ mode, autoTier, tier: tierFor(mode, autoTier) });
  },
  setMode: (mode) => {
    try { if (mode === 'auto') window.localStorage.removeItem(KEY); else window.localStorage.setItem(KEY, mode); } catch { /* private mode */ }
    set((s) => ({ mode, tier: tierFor(mode, s.autoTier) }));
  },
  degrade: () => {
    const s = get();
    if (s.mode !== 'auto' || s.autoTier === 'low') return false;
    const autoTier: Quality = s.autoTier === 'high' ? 'medium' : 'low';
    set({ autoTier, tier: autoTier });
    return true;
  },
}));

/** True when the current tier is at least `min`. */
export const useTierAtLeast = (min: Quality) => useQuality((s) => RANK[s.tier] >= RANK[min]);
export const tierAtLeast = (tier: Quality, min: Quality) => RANK[tier] >= RANK[min];
