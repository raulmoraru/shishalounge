'use client';
import { useMemo, type ComponentProps, type RefObject } from 'react';
import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';

/**
 * drei's <Html> re-mounts its DOM root when its portal target changes. By default that target changes once, right after
 * the first render (when R3F connects its events), and React 19 reports the root being torn down mid-commit as an error.
 * Waiting until the target is known means it never changes: one mount, no warning.
 */
export default function StableHtml(props: ComponentProps<typeof Html>) {
  const connected = useThree((s) => s.events.connected) as HTMLElement | undefined;
  const portal = useMemo(() => ({ current: connected ?? null }) as RefObject<HTMLElement>, [connected]);
  if (!connected) return null;
  return <Html {...props} portal={portal} />;
}
