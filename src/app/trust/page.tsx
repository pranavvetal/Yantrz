// ============================================================
// Yantrz — Trust Tiers & Reputation Level-Up
// ============================================================

"use client";

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Clock, ArrowRight } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';
import { TRUST_TIER_DEFINITIONS, getTierActionsToLevelUp } from '@/lib/trust';
import { useCountUp } from '@/lib/useMotion';

export default function TrustPage() {
  const router = useRouter();
  const { currentUser, userBadges, isMounted } = useAppContext();

  const myBadges = useMemo(() => {
    return userBadges.filter((ub) => ub.user_id === currentUser?.id && ub.verified);
  }, [userBadges, currentUser]);

  const levelUpTasks = useMemo(() => {
    if (!currentUser) return [];
    return getTierActionsToLevelUp(currentUser, myBadges.length);
  }, [currentUser, myBadges]);

  const completedCount = levelUpTasks.filter((t) => t.completed).length;
  const progressPercent = Math.round((completedCount / (levelUpTasks.length || 1)) * 100);
  const animatedProgress = useCountUp(progressPercent, isMounted && Boolean(currentUser));

  if (!isMounted || !currentUser) {
    return (
      <div className="min-h-screen bg-[#f2f3f5] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-[#23272e] border-t-[#e0a82e] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f2f3f5] text-[#23272e] flex flex-col font-sans">
      <Navbar />

      {/* Editorial Header Band */}
      <header className="bg-[#d8dce3] border-b border-[#c2c8d2] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-2">
          <div className="animate-fade-up flex items-center gap-2.5">
            <span className="w-6 h-[2px] bg-[#e0a82e] inline-block shrink-0" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3a404a]">
              PROGRESSIVE TRUST ARCHITECTURE
            </span>
          </div>
          <h1 className="animate-fade-up font-serif text-3xl font-semibold text-[#23272e]">
            Trust Tier &amp; Clearance Standing.
          </h1>
          <p className="animate-fade-up text-xs sm:text-sm text-[#3a404a]">
            Higher-risk equipment requires higher Trust Tiers. Advance automatically through verified training, on-time returns, and clean inspection reports.
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {/* Current Standing Card */}
        <div className="bg-white rounded-[3px] border border-[#cfd5df] border-t-4 border-t-[#e0a82e] p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-[#e5e8ee]">
            <div>
              <span className="text-[10px] font-semibold text-[#4b5360] uppercase tracking-[0.1em] block">
                Current Standing
              </span>
              <div className="flex flex-wrap items-center gap-3 mt-1">
                <span className="font-serif text-3xl sm:text-4xl font-bold text-[#23272e]">
                  Trust Tier {currentUser.trust_tier}
                </span>
                <span className="bg-[#f0fdf4] text-[#15803d] border border-[#bbf7d0] text-xs font-semibold px-3 py-1 rounded-[3px]">
                  {TRUST_TIER_DEFINITIONS[currentUser.trust_tier].title.split('—')[1]}
                </span>
              </div>
              <p className="text-xs text-[#454c57] mt-1.5">
                {TRUST_TIER_DEFINITIONS[currentUser.trust_tier].description}
              </p>
            </div>

            <div className="sm:text-right">
              <span className="font-serif text-3xl font-bold text-[#23272e] tabular-nums">
                {animatedProgress}%
              </span>
              <span className="text-xs text-[#4b5360] block font-medium">
                Milestone Progress
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-6">
            <div className="flex justify-between items-center text-xs font-semibold text-[#23272e] mb-2">
              <span>Next Tier Milestone: Tier {Math.min(3, currentUser.trust_tier + 1)}</span>
              <span className="font-mono">{completedCount} / {levelUpTasks.length} Complete</span>
            </div>
            <div className="w-full h-2.5 bg-[#e5e8ee] rounded-[3px] overflow-hidden">
              <div
                className="h-full bg-[#e0a82e] rounded-[3px] transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Action Checklist to Level Up */}
          <div className="mt-6 pt-6 border-t border-[#e5e8ee]">
            <h2 className="text-[11px] font-semibold text-[#454c57] uppercase tracking-[0.1em] mb-3">
              Requirements to Advance Your Tier
            </h2>
            <div className="space-y-2 text-xs">
              {levelUpTasks.map((t, idx) => (
                <div
                  key={idx}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className={`animate-fade-up p-3.5 rounded-[3px] border flex items-center justify-between gap-3 ${
                    t.completed
                      ? 'bg-[#f0fdf4] border-[#bbf7d0] text-[#23272e]'
                      : 'bg-[#f8f9fa] border-[#e2e5ea] text-[#454c57]'
                  }`}
                >
                  <span className="font-medium">{t.task}</span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                      t.completed ? 'text-[#15803d]' : 'text-[#4b5360]'
                    }`}
                  >
                    {t.completed ? (
                      <>
                        <Check className="w-3.5 h-3.5" strokeWidth={2.25} />
                        <span>Completed</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>In Progress</span>
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => router.push('/profile')}
                className="editorial-link inline-flex items-center gap-1.5 text-xs font-semibold text-[#23272e]"
              >
                <span>Upload Safety Certificate to Fulfill Requirement</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Tier Roadmap Matrix */}
        <div className="mt-10">
          <div className="flex items-center gap-2.5 mb-4">
            <span className="w-5 h-[2px] bg-[#e0a82e] inline-block shrink-0" />
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#3a404a]">
              University Equipment Trust Hierarchy
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {TRUST_TIER_DEFINITIONS.map((def, idx) => {
              const isCurrent = currentUser.trust_tier === def.tier;

              return (
                <div
                  key={def.tier}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className={`editorial-card animate-fade-up p-5 flex flex-col justify-between ${
                    isCurrent ? 'border-t-4 border-t-[#e0a82e]' : ''
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-mono text-[10px] text-[#4b5360] font-semibold uppercase">
                        Tier {def.tier}
                      </span>
                      {isCurrent && (
                        <span className="bg-[#23272e] text-[#e0a82e] text-[9px] font-semibold px-2 py-0.5 rounded-[3px] uppercase">
                          You Are Here
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif font-semibold text-[#23272e] text-base">
                      {def.title.split('—')[1]}
                    </h3>
                    <p className="text-[#454c57] text-[11px] mt-1.5 leading-relaxed">
                      {def.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#e5e8ee]">
                    <span className="text-[10px] font-semibold text-[#7c5608] uppercase tracking-wider block">
                      Unlocked Hardware
                    </span>
                    <span className="text-[11px] text-[#23272e] font-medium mt-0.5 block">
                      {def.allowedEquipment}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
