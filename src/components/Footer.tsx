// ============================================================
// Yantrz — Editorial Global Footer
// ============================================================

"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShieldCheck, Lock } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#06090f] text-[#cbd5e1] border-t border-[#1f2633] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-[#1f2633]">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <Image
                src="/logo.png"
                alt="Yantrz logo"
                width={32}
                height={32}
                className="w-8 h-8 rounded-[3px] object-contain bg-[#06090f] border border-[#242c3b] p-0.5"
              />
              <div>
                <span className="font-serif text-lg font-bold text-white tracking-tight block leading-none">
                  Yantrz
                </span>
                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#e0a82e]">
                  Campus Equipment Sharing
                </span>
              </div>
            </div>
            <p className="text-xs text-[#94a3b8] leading-relaxed max-w-xs">
              Verified equipment discovery, fair weekly quotas, QR check-in with Supervisor PINs, and a tamper-evident SHA-256 audit ledger.
            </p>
          </div>

          {/* Navigation */}
          <div className="space-y-2.5 text-xs">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#e0a82e] block">
              Platform
            </span>
            <div className="grid grid-cols-2 gap-y-2 gap-x-4">
              <Link href="/" className="editorial-link text-[#cbd5e1] hover:text-white w-fit">
                Discovery
              </Link>
              <Link href="/my-bookings" className="editorial-link text-[#cbd5e1] hover:text-white w-fit">
                My Bookings
              </Link>
              <Link href="/checkin" className="editorial-link text-[#cbd5e1] hover:text-white w-fit">
                QR Check-in
              </Link>
              <Link href="/return" className="editorial-link text-[#cbd5e1] hover:text-white w-fit">
                Return Flow
              </Link>
              <Link href="/trust" className="editorial-link text-[#cbd5e1] hover:text-white w-fit">
                Trust &amp; Safety
              </Link>
              <Link href="/audit" className="editorial-link text-[#cbd5e1] hover:text-white w-fit">
                Audit Trail
              </Link>
            </div>
          </div>

          {/* Governance */}
          <div className="space-y-2.5 text-xs">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#e0a82e] block">
              Governance &amp; Trust
            </span>
            <div className="space-y-2 text-[#94a3b8]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#e0a82e] shrink-0" strokeWidth={1.75} />
                <span>Human-in-the-loop approvals &amp; penalties</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-[#e0a82e] shrink-0" strokeWidth={1.75} />
                <span>SHA-256 hash-chained audit ledger</span>
              </div>
              <Link href="/privacy" className="editorial-link text-[#cbd5e1] hover:text-white inline-block pt-1">
                Privacy &amp; Audit Governance →
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#94a3b8]">
          <span>© {new Date().getFullYear()} Yantrz Campus Lab Network.</span>
          <span>Demo data is fictional. People decide every approval and penalty.</span>
        </div>
      </div>
    </footer>
  );
};
