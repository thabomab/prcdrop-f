import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { API_CONFIG } from '../services/api';
import type { PreviewState } from '../types';

const STATES: { id: PreviewState; label: string }[] = [
  { id: 'populated', label: 'Populated' },
  { id: 'empty', label: 'Empty' },
  { id: 'loading', label: 'Loading' },
  { id: 'error', label: 'Error' },
];

export function PreviewStateSwitcher() {
  const { previewState, changePreviewState } = useApp();
  const [expanded, setExpanded] = useState(false);

  // Strictly only rendered when VITE_USE_MOCKS=true
  if (!API_CONFIG.useMocks) return null;

  return (
    <div className="fixed bottom-4 left-4 z-40">
      {expanded ? (
        <div className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md shadow-lg p-1.5 flex items-center gap-1 animate-slide-up">
          <span className="text-[11px] font-mono text-[#64748B] dark:text-[#A1A1AA] pl-2 pr-1 whitespace-nowrap">
            Mock:
          </span>
          {STATES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => changePreviewState(s.id)}
              className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                previewState === s.id
                  ? 'bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B]'
                  : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]'
              }`}
            >
              {s.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-label="Collapse preview controls"
            className="p-1 rounded-md text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label="Toggle mock preview state controls"
          className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white/90 dark:bg-[#111113]/90 backdrop-blur-md text-[11px] font-mono text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] shadow-xs transition-colors cursor-pointer"
        >
          <span>Preview: {previewState}</span>
          <ChevronUp className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}
