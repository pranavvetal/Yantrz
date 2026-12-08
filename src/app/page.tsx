// ============================================================
// Yantrz — Discovery & Equipment Catalog
// ============================================================

"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Search, MapPin, Check, Clock, AlertTriangle } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';
import { checkEligibility } from '@/lib/eligibility';
import { useCountUp } from '@/lib/useMotion';

const CATEGORIES = [
  { id: 'all', label: 'All Equipment' },
  { id: 'equipment', label: 'Fabricators & Tools' },
  { id: 'lab_space', label: 'Lab Space & Benches' },
  { id: 'instrument', label: 'Analytical Instruments' },
  { id: 'device', label: 'Electronics & Testing' },
];

export default function DiscoveryPage() {
  const router = useRouter();
  const { resources, currentUser, isMounted } = useAppContext();

  // Filters & Sorting state
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState('');
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(100000);
  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'price_desc' | 'soonest'>('relevance');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Sliding underline measurement for category tabs
  const tabsContainerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  useEffect(() => {
    const activeBtn = tabRefs.current[selectedCategory];
    const container = tabsContainerRef.current;
    if (activeBtn && container) {
      setIndicatorStyle({
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
      });
    }
  }, [selectedCategory, isMounted]);

  const weeklyHoursCount = useCountUp(currentUser?.weekly_booked_hours || 0, isMounted && Boolean(currentUser));

  // Filtered & Sorted Resources
  const filteredResources = useMemo(() => {
    const q = debouncedSearchTerm.trim().toLowerCase();
    return resources
      .filter((res) => {
        const searchMatches =
          !q ||
          res.name.toLowerCase().includes(q) ||
          res.description.toLowerCase().includes(q) ||
          res.location.toLowerCase().includes(q);

        const categoryMatches =
          selectedCategory === 'all' || res.category === selectedCategory;

        const locationMatches =
          !locationFilter ||
          res.location.toLowerCase().includes(locationFilter.toLowerCase());

        const priceMatches = res.hourly_rate <= maxPrice;

        const eligibility = checkEligibility(currentUser, res);
        const eligibilityMatches = !eligibleOnly || eligibility.isEligible;

        return searchMatches && categoryMatches && locationMatches && priceMatches && eligibilityMatches;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.hourly_rate - b.hourly_rate;
        if (sortBy === 'price_desc') return b.hourly_rate - a.hourly_rate;
        if (sortBy === 'soonest') {
          if (a.status === 'available' && b.status !== 'available') return -1;
          if (a.status !== 'available' && b.status === 'available') return 1;
        }
        return 0;
      });
  }, [resources, debouncedSearchTerm, selectedCategory, locationFilter, eligibleOnly, maxPrice, sortBy, currentUser]);

  if (!isMounted) {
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
      <header className="bg-[#d8dce3] border-b border-[#c2c8d2] py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div
                className="animate-fade-up flex items-center gap-2.5"
                style={{ animationDelay: '0ms' }}
              >
                <span className="w-6 h-[2px] bg-[#e0a82e] inline-block shrink-0" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3a404a]">
                  CAMPUS EQUIPMENT NETWORK
                </span>
              </div>

              <h1
                className="animate-fade-up font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#23272e] leading-tight"
                style={{ animationDelay: '80ms' }}
              >
                Discover verified research assets.
              </h1>

              <p
                className="animate-fade-up text-sm sm:text-[15px] text-[#3a404a] leading-relaxed"
                style={{ animationDelay: '160ms' }}
              >
                Check instant badge eligibility, transparent waitlists, and reserve calibrated
                hardware with zero gatekeeping.
              </p>
            </div>

            {/* User Quick Standing Card */}
            {currentUser && (
              <div
                className="animate-fade-up bg-white border border-[#c2c8d2] border-t-4 border-t-[#e0a82e] rounded-[3px] p-4 text-xs space-y-2 min-w-[240px] shadow-sm"
                style={{ animationDelay: '240ms' }}
              >
                <div className="flex justify-between items-center gap-4">
                  <span className="text-[#4b5360]">Signed in as</span>
                  <span className="font-semibold text-[#23272e]">{currentUser.full_name}</span>
                </div>
                <div className="flex justify-between items-center gap-4">
                  <span className="text-[#4b5360]">Trust Tier</span>
                  <span className="font-semibold text-[#15803d]">Tier {currentUser.trust_tier}</span>
                </div>
                <div className="flex justify-between items-center gap-4">
                  <span className="text-[#4b5360]">Weekly Usage</span>
                  <span className="font-mono font-semibold text-[#23272e] tabular-nums">
                    {weeklyHoursCount} / 30 hrs
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Search Bar */}
          <div
            className="animate-fade-up mt-7 relative max-w-3xl"
            style={{ animationDelay: '240ms' }}
          >
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#4b5360]">
              <Search className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <input
              type="text"
              placeholder="Search by equipment name, keywords (e.g. laser, microscope, 3D printer), or building..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white border border-[#c2c8d2] rounded-[3px] text-sm text-[#23272e] placeholder-[#525a66] shadow-xs focus:border-[#23272e]"
            />
          </div>
        </div>
      </header>

      {/* Main Content & Filters */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {/* Category Tabs with Sliding Amber Underline */}
        <div className="border-b border-[#cfd5df] overflow-x-auto scrollbar-none">
          <div ref={tabsContainerRef} className="relative inline-flex items-center gap-1 min-w-max">
            {CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  ref={(el) => {
                    tabRefs.current[cat.id] = el;
                  }}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-2.5 text-xs whitespace-nowrap transition-colors ${
                    isActive
                      ? 'font-semibold text-[#23272e]'
                      : 'font-medium text-[#4b5360] hover:text-[#23272e]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}

            <span
              aria-hidden="true"
              className="absolute bottom-0 h-[2px] bg-[#e0a82e] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                left: indicatorStyle.left,
                width: indicatorStyle.width,
              }}
            />
          </div>
        </div>

        {/* Secondary Filter Bar */}
        <div className="bg-white p-4 rounded-[3px] border border-[#cfd5df] shadow-xs mt-4 mb-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-center text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#23272e]">
            <input
              type="checkbox"
              checked={eligibleOnly}
              onChange={(e) => setEligibleOnly(e.target.checked)}
              className="w-4 h-4 accent-[#e0a82e] rounded-[3px] border-[#c5cbd5]"
            />
            <span>Show Only Eligible for Me</span>
          </label>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#454c57]">Location:</span>
            <input
              type="text"
              placeholder="e.g. Workshop, Lab"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="bg-[#f8f9fa] border border-[#cfd5df] rounded-[3px] px-2.5 py-1.5 text-[#23272e] flex-1"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#454c57] whitespace-nowrap">Max Rate:</span>
            <input
              type="range"
              min={0}
              max={10000}
              step={100}
              value={Math.min(maxPrice, 10000)}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMaxPrice(v >= 10000 ? 100000 : v);
              }}
              className="w-full accent-[#e0a82e]"
            />
            <span className="font-mono font-semibold text-[#23272e] w-16 text-right">
              {maxPrice >= 10000 ? 'Any' : `₹${maxPrice}`}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2">
            <span className="font-semibold text-[#454c57]">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#f8f9fa] border border-[#cfd5df] rounded-[3px] px-2.5 py-1.5 text-[#23272e] font-medium cursor-pointer"
            >
              <option value="relevance">Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="soonest">Soonest Available</option>
            </select>
          </div>
        </div>

        {/* Results Counter */}
        <div className="flex justify-between items-center mb-4">
          <p className="text-[11px] font-semibold text-[#454c57] uppercase tracking-[0.1em]">
            Displaying {filteredResources.length} of {resources.length} campus assets
          </p>
        </div>

        {/* Equipment Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredResources.map((res, idx) => {
            const eligibility = checkEligibility(currentUser, res);
            const staggerDelay = Math.min(idx * 50, 350);

            return (
              <div
                key={res.id}
                onClick={() => router.push(`/resources/${res.id}`)}
                style={{ animationDelay: `${staggerDelay}ms` }}
                className="editorial-card animate-fade-up group overflow-hidden cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {/* Photo & Status Tags */}
                  <div className="relative h-48 w-full bg-[#e5e8ee] overflow-hidden border-b border-[#e2e5ea]">
                    <Image
                      src={
                        res.image_url ||
                        res.image ||
                        res.baselinePhotoUrl ||
                        'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800'
                      }
                      alt={res.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="bg-[#23272e] text-white text-[10px] font-semibold px-2.5 py-1 rounded-[3px] uppercase tracking-wider">
                        {res.category.replace('_', ' ')}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2.5 py-1 rounded-[3px] uppercase border ${
                          res.status === 'available'
                            ? 'bg-white text-[#15803d] border-[#bbf7d0]'
                            : 'bg-white text-[#991b1b] border-[#fecaca]'
                        }`}
                      >
                        {res.status}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3">
                      {eligibility.isEligible ? (
                        <span className="bg-[#15803d] text-white text-[10px] font-semibold px-2.5 py-1 rounded-[3px] flex items-center gap-1 shadow-xs">
                          <Check className="w-3 h-3" strokeWidth={2.25} />
                          <span>Eligible</span>
                        </span>
                      ) : eligibility.hasPending ? (
                        <span className="bg-[#fef7e6] text-[#7c5608] border border-[#e0a82e] text-[10px] font-semibold px-2.5 py-1 rounded-[3px] flex items-center gap-1 shadow-xs">
                          <Clock className="w-3 h-3" strokeWidth={2} />
                          <span>Pending</span>
                        </span>
                      ) : (
                        <span className="bg-[#23272e] text-[#f2f3f5] text-[10px] font-semibold px-2.5 py-1 rounded-[3px] flex items-center gap-1 shadow-xs">
                          <AlertTriangle className="w-3 h-3 text-[#e0a82e]" strokeWidth={2} />
                          <span>Prerequisites Needed</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body Details */}
                  <div className="p-5">
                    <h3 className="font-serif text-lg font-semibold text-[#23272e] leading-snug">
                      {res.name}
                    </h3>
                    <p className="text-xs text-[#4b5360] mt-1.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#525a66] shrink-0" strokeWidth={1.75} />
                      <span>{res.location}</span>
                    </p>

                    <p className="text-xs text-[#3f4652] mt-3 line-clamp-2 leading-relaxed">
                      {res.description}
                    </p>

                    {/* Requirements Tags */}
                    <div className="mt-3.5 pt-3 border-t border-[#e5e8ee] flex flex-wrap gap-1.5 text-[10px]">
                      {res.min_trust_tier > 0 && (
                        <span className="bg-[#f2f3f5] text-[#23272e] px-2 py-0.5 rounded-[3px] font-semibold border border-[#cfd5df]">
                          Tier {res.min_trust_tier}+
                        </span>
                      )}
                      {res.requires_supervisor && (
                        <span className="bg-[#fef7e6] text-[#7c5608] px-2 py-0.5 rounded-[3px] font-semibold border border-[#e0a82e]/60">
                          Supervisor PIN
                        </span>
                      )}
                      {res.max_booking_hours && (
                        <span className="bg-[#f8f9fa] text-[#454c57] px-2 py-0.5 rounded-[3px] font-medium border border-[#e2e5ea]">
                          Max {res.max_booking_hours}h / booking
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer Pricing & CTA */}
                <div className="px-5 py-3 bg-[#f8f9fa] border-t border-[#e5e8ee] flex items-center justify-between">
                  <div>
                    <span className="text-base font-bold text-[#23272e] font-mono">
                      ₹{res.hourly_rate}
                    </span>
                    <span className="text-[11px] text-[#4b5360] font-medium"> / hour</span>
                  </div>

                  <span className="editorial-link text-xs font-semibold text-[#23272e]">
                    Inspect &amp; Book →
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Empty State (short helpful sentence + one button, no illustrations) */}
        {filteredResources.length === 0 && (
          <div className="bg-white rounded-[3px] border border-[#cfd5df] p-10 text-center my-8">
            <p className="text-sm text-[#3a404a]">
              No equipment matches your current filters. Clear your filters to view all campus assets.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('all');
                setLocationFilter('');
                setEligibleOnly(false);
                setMaxPrice(100000);
              }}
              className="btn-press mt-4 px-4 py-2 bg-[#23272e] hover:bg-[#171a1f] text-white rounded-[3px] text-xs font-semibold"
            >
              Reset Filters
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
