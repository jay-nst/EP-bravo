// src/app/(main)/pulse/page.tsx
'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Spinner } from '@naraspace-technology/nds/components';

// window 크기·mapbox 를 쓰므로 클라이언트에서만 그린다
const PulseBoard = dynamic(() => import('@/components/pulse/PulseBoard'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[calc(100dvh-var(--header-height))] w-full items-center justify-center bg-bg-tertiary">
      <Spinner aria-label="지도 로딩 중" />
    </div>
  ),
});

export default function PulsePage() {
  return (
    <Suspense>
      <PulseBoard />
    </Suspense>
  );
}
