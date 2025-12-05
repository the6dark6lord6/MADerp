'use client';

/**
 * Client-side wrapper for DevModeBadge
 * Required to avoid SSR issues with DevModeContext
 */

import dynamic from 'next/dynamic';

export const ClientDevModeBadge = dynamic(
  () => import("./DevModeBadge").then(mod => ({ default: mod.DevModeBadge })),
  { ssr: false }
);
