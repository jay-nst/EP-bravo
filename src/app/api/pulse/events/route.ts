// src/app/api/pulse/events/route.ts
import { NextResponse } from 'next/server';
import { loadEvents } from '@/lib/pulse/events-source';

export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await loadEvents();
  return NextResponse.json(result);
}
