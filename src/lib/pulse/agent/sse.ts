// src/lib/pulse/agent/sse.ts
import type { AgentEvent } from '@/types/pulse';

export function encodeEvent(e: AgentEvent): string {
  return `data: ${JSON.stringify(e)}\n\n`;
}

/** 완성된 이벤트만 꺼내고, 남은 조각은 rest 로 돌려준다 */
export function parseSseBuffer(buffer: string): { events: AgentEvent[]; rest: string } {
  const parts = buffer.split('\n\n');
  const rest = parts.pop() ?? '';
  const events: AgentEvent[] = [];
  for (const part of parts) {
    const line = part.split('\n').find((l) => l.startsWith('data: '));
    if (!line) continue;
    events.push(JSON.parse(line.slice(6)) as AgentEvent);
  }
  return { events, rest };
}
