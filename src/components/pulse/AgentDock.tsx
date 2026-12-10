// src/components/pulse/AgentDock.tsx
'use client';

import { useState } from 'react';
import { SUGGESTED_QUESTIONS } from '@/lib/pulse/agent/scenarios';

export default function AgentDock({ onSend, busy }: { onSend: (q: string) => void; busy: boolean }) {
  const [text, setText] = useState('');
  const submit = (q: string) => {
    if (!q.trim()) return;
    onSend(q);
    setText('');
  };
  return (
    <div className="pointer-events-auto flex w-[min(640px,calc(100vw-32px))] flex-col gap-8">
      <div className="flex flex-wrap justify-center gap-6">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button key={q} type="button" disabled={busy} onClick={() => submit(q)}
            className="rounded-sm bg-bg-secondary/88 px-10 py-6 text-body-xs-regular text-text-primary backdrop-blur-md inset-ring-1 inset-ring-border-tertiary hover:text-text-interactive-primary">
            {q}
          </button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); submit(text); }}
        className="flex items-center gap-8 rounded-md bg-bg-secondary/92 px-16 py-10 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
        <span className="text-body-sm-medium text-text-interactive-primary">EP Agent</span>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="무엇이든 물어보세요"
          aria-label="Agent 에게 질문" className="min-w-0 flex-1 bg-transparent text-body-md-regular text-text-primary outline-none placeholder:text-text-tertiary" />
        <button type="submit" disabled={busy || !text.trim()} className="rounded-sm bg-bg-interactive-primary px-12 py-6 text-body-sm-medium text-text-inverse disabled:opacity-40">
          보내기
        </button>
      </form>
    </div>
  );
}
