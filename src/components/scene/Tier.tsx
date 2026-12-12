'use client';
import type { ReactNode } from 'react';
import { useTierAtLeast, type Quality } from '@/store/useQuality';

/** Renders its children only at or above a graphics tier (accent lights, particles, other extras). */
export default function Tier({ min, children }: { min: Quality; children: ReactNode }) {
  return useTierAtLeast(min) ? <>{children}</> : null;
}
