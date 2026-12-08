import React from 'react';
import Link from 'next/link';
import { Compass, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#f2f3f5] text-[#23272e] flex items-center justify-center p-6">
      <main className="max-w-md w-full bg-white border border-[#cfd5df] border-t-4 border-t-[#e0a82e] rounded-[3px] p-8 shadow-xs space-y-5 text-center">
        <div className="w-12 h-12 mx-auto rounded-[3px] bg-[#fef3c7] text-[#92400e] flex items-center justify-center">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#4b5360]">
            404 — Page Not Found
          </p>
          <h1 className="font-serif text-2xl font-bold text-[#23272e]">
            Lab resource or page not found
          </h1>
          <p className="text-sm text-[#4b5360] leading-relaxed">
            The requested equipment entry or route does not exist or may have been archived.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#23272e] text-white text-xs font-semibold uppercase tracking-[0.06em] rounded-[3px] hover:bg-[#3a404a]"
          >
            <Home className="w-3.5 h-3.5" aria-hidden="true" />
            Return to Equipment Catalog
          </Link>
        </div>
      </main>
    </div>
  );
}
