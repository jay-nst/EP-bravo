// src/app/(main)/pulse/page.tsx
'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';

// window 크기·mapbox 를 쓰므로 클라이언트에서만 그린다
const PulseBoard = dynamic(() => import('@/components/pulse/PulseBoard'), { ssr: false });

export default function PulsePage() {
  return (
    <Suspense>
      <PulseBoard />
    </Suspense>
  );
}
