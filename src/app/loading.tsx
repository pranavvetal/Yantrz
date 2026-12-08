import React from 'react';

export default function Loading() {
  return (
    <div
      className="min-h-screen bg-[#f2f3f5] flex flex-col items-center justify-center gap-3 p-6"
      role="status"
      aria-live="polite"
    >
      <div className="w-7 h-7 border-2 border-[#23272e] border-t-[#e0a82e] rounded-full animate-spin" />
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#4b5360]">
        Loading Yantrz...
      </p>
    </div>
  );
}
