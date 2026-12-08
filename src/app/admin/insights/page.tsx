// ============================================================
// Yantrz — Administrative Analytics & Insights
// ============================================================

"use client";

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';
import { useCountUp } from '@/lib/useMotion';

const InsightsCharts = dynamic(
  () => import('@/components/InsightsCharts').then((m) => m.InsightsCharts),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
        <div className="h-80 bg-white rounded-[3px] border border-[#cfd5df] animate-pulse" />
        <div className="h-80 bg-white rounded-[3px] border border-[#cfd5df] animate-pulse" />
      </div>
    ),
  }
);

export default function InsightsPage() {
  const { resources, bookings, waitlist, incidents, auditLogs, certificates, isMounted } = useAppContext();

  const utilisationData = useMemo(() => {
    return resources.map((r) => {
      const rBookings = bookings.filter((b) => b.resource_id === r.id);
      const bookedHours = rBookings.reduce((sum, b) => {
        const hrs = (new Date(b.end_time).getTime() - new Date(b.start_time).getTime()) / 3600000;
        return sum + (Number.isFinite(hrs) && hrs > 0 ? hrs : 0);
      }, 0);
      const totalAvailableHours = 12 * 7;
      const utilPercent = Math.min(100, Math.round((bookedHours / totalAvailableHours) * 100));

      return {
        name: r.name.split(' ').slice(0, 2).join(' '),
        utilization: utilPercent,
        bookedHours: Math.round(bookedHours * 10) / 10,
        bookingsCount: rBookings.length,
      };
    });
  }, [resources, bookings]);

  const purposeShareData = useMemo(() => {
    const counts: Record<string, number> = {
      course_project: 0,
      research: 0,
      startup_prototype: 0,
      casual_use: 0,
    };
    bookings.forEach((b) => {
      counts[b.purpose_type] = (counts[b.purpose_type] || 0) + 1;
    });

    return [
      { name: 'Course Projects', value: counts.course_project, color: '#23272e' },
      { name: 'Academic Research', value: counts.research, color: '#e0a82e' },
      { name: 'Startup Prototypes', value: counts.startup_prototype, color: '#525a66' },
      { name: 'General / Casual', value: counts.casual_use, color: '#9ca3af' },
    ];
  }, [bookings]);

  const statusBreakdownData = useMemo(() => {
    const statuses = ['pending', 'approved', 'checked_in', 'returned', 'waitlisted', 'overdue', 'cancelled'];
    return statuses.map((s) => ({
      status: s.replace('_', ' '),
      count: bookings.filter((b) => b.status === s).length,
    }));
  }, [bookings]);

  const totalBookedHours = useMemo(() => {
    return (
      Math.round(
        bookings.reduce((sum, b) => {
          const hrs = (new Date(b.end_time).getTime() - new Date(b.start_time).getTime()) / 3600000;
          return sum + (Number.isFinite(hrs) && hrs > 0 ? hrs : 0);
        }, 0) * 10
      ) / 10
    );
  }, [bookings]);

  const animatedBookedHours = useCountUp(totalBookedHours, isMounted);
  const animatedAuditCount = useCountUp(auditLogs.length, isMounted);
  const animatedWaitlistCount = useCountUp(waitlist.length, isMounted);

  const approvedCertsCount = certificates.filter((c) => c.status === 'approved').length;
  const resolvedIncidentsCount = incidents.filter((i) => i.status === 'resolved').length;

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

      <header className="bg-[#d8dce3] border-b border-[#c2c8d2] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="animate-fade-up flex items-center gap-2.5">
              <span className="w-6 h-[2px] bg-[#e0a82e] inline-block shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3a404a]">
                LIVE SYSTEM METRICS
              </span>
            </div>
            <h1 className="animate-fade-up font-serif text-3xl font-semibold text-[#23272e]">
              Yantrz System Insights &amp; Utilization.
            </h1>
            <p className="animate-fade-up text-xs sm:text-sm text-[#3a404a]">
              Live telemetry computed directly from reservations, equipment catalog, waitlists, and the audit ledger.
            </p>
          </div>

          <div className="bg-white px-4 py-3 rounded-[3px] border border-[#c2c8d2] border-t-4 border-t-[#e0a82e] text-xs">
            <span className="text-[#4b5360] block font-semibold uppercase text-[10px] tracking-wider">
              Active Fleet
            </span>
            <span className="font-serif text-xl font-bold text-[#23272e]">
              {resources.filter((r) => r.status === 'available').length} / {resources.length}
            </span>
            <span className="text-[#4b5360] text-[10px] block">Operational assets</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="editorial-card p-5">
            <span className="text-[10px] font-semibold text-[#4b5360] uppercase tracking-[0.1em] block">
              Booked Hours
            </span>
            <span className="font-serif text-2xl font-bold text-[#23272e] mt-1 block tabular-nums">
              {animatedBookedHours} hrs
            </span>
            <span className="text-[11px] text-[#454c57]">{bookings.length} total reservations</span>
          </div>

          <div className="editorial-card p-5">
            <span className="text-[10px] font-semibold text-[#4b5360] uppercase tracking-[0.1em] block">
              Audit Blocks Signed
            </span>
            <span className="font-serif text-2xl font-bold text-[#23272e] mt-1 block tabular-nums">
              {animatedAuditCount}
            </span>
            <span className="text-[11px] text-[#454c57]">SHA-256 chained entries</span>
          </div>

          <div className="editorial-card p-5">
            <span className="text-[10px] font-semibold text-[#4b5360] uppercase tracking-[0.1em] block">
              Active Waitlist
            </span>
            <span className="font-serif text-2xl font-bold text-[#23272e] mt-1 block tabular-nums">
              {animatedWaitlistCount} entries
            </span>
            <span className="text-[11px] text-[#454c57]">Auto-promoted on cancel</span>
          </div>

          <div className="editorial-card p-5">
            <span className="text-[10px] font-semibold text-[#4b5360] uppercase tracking-[0.1em] block">
              Incident Rate
            </span>
            <span className="font-serif text-2xl font-bold text-[#23272e] mt-1 block tabular-nums">
              {bookings.length > 0 ? ((incidents.length / bookings.length) * 100).toFixed(1) : '0.0'}%
            </span>
            <span className="text-[11px] text-[#454c57]">{incidents.length} total incidents</span>
          </div>
        </div>

        {/* Charts Grid (dynamically loaded) */}
        <InsightsCharts
          utilisationData={utilisationData}
          statusBreakdownData={statusBreakdownData}
          purposeShareData={purposeShareData}
          totalBookings={bookings.length}
          auditLogsCount={auditLogs.length}
          approvedCertsCount={approvedCertsCount}
          totalCertificatesCount={certificates.length}
          resolvedIncidentsCount={resolvedIncidentsCount}
          totalIncidentsCount={incidents.length}
        />
      </main>
    </div>
  );
}
