// src/app/(main)/pulse/layout.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pulse | EarthPaper',
};

export default function PulseLayout({ children }: { children: React.ReactNode }) {
  return children;
}
