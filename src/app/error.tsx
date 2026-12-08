'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled page error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#f2f3f5] text-[#23272e] flex items-center justify-center p-6">
      <main className="max-w-md w-full bg-white border border-[#cfd5df] border-t-4 border-t-[#e0a82e] rounded-[3px] p-8 shadow-xs space-y-5 text-center">
        <div className="w-12 h-12 mx-auto rounded-[3px] bg-[#fee2e2] text-[#991b1b] flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-serif text-2xl font-bold text-[#23272e]">
            Something went wrong
          </h1>
          <p className="text-sm text-[#4b5360] leading-relaxed">
            An unexpected error interrupted this page. Your saved laboratory records and bookings remain intact.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#23272e] text-white text-xs font-semibold uppercase tracking-[0.06em] rounded-[3px] hover:bg-[#3a404a]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#f8f9fa] border border-[#cfd5df] text-[#23272e] text-xs font-semibold uppercase tracking-[0.06em] rounded-[3px] hover:bg-[#e5e8ee]"
          >
            <Home className="w-3.5 h-3.5" aria-hidden="true" />
            Back to Catalog
          </Link>
        </div>
      </main>
    </div>
  );
}
