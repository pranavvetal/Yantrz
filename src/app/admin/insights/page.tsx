// ============================================================
// Yantrz — Administrative Analytics & Insights
// ============================================================

"use client";

import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';
import { useCountUp } from '@/lib/useMotion';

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

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          <div className="bg-white rounded-[3px] border border-[#cfd5df] p-6 shadow-xs">
            <h2 className="text-sm font-semibold text-[#23272e] uppercase tracking-[0.08em] mb-1">
              Resource Utilization Rate (%)
            </h2>
            <p className="text-xs text-[#4b5360] mb-6">
              Percentage of 84-hour weekly capacity booked per listed asset.
            </p>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={utilisationData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e8ee" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#3a404a' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#3a404a' }} />
                  <Tooltip />
                  <Bar
                    dataKey="utilization"
                    fill="#23272e"
                    radius={[3, 3, 0, 0]}
                    name="Utilization %"
                    isAnimationActive={true}
                    animationDuration={450}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-[3px] border border-[#cfd5df] p-6 shadow-xs">
            <h2 className="text-sm font-semibold text-[#23272e] uppercase tracking-[0.08em] mb-1">
              Booking Lifecycle Breakdown
            </h2>
            <p className="text-xs text-[#4b5360] mb-6">
              Live count of reservations by current workflow state.
            </p>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusBreakdownData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e8ee" />
                  <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#3a404a' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#3a404a' }} />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    fill="#e0a82e"
                    radius={[3, 3, 0, 0]}
                    name="Reservations"
                    isAnimationActive={true}
                    animationDuration={450}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-[3px] border border-[#cfd5df] p-6 shadow-xs">
            <h2 className="text-sm font-semibold text-[#23272e] uppercase tracking-[0.08em] mb-1">
              Reservations by Purpose Type
            </h2>
            <p className="text-xs text-[#4b5360] mb-4">
              Live distribution across academic courses, research, startups, and general use.
            </p>

            {bookings.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-[#4b5360]">
                No reservations recorded yet.
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="h-56 w-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={purposeShareData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={75}
                        innerRadius={45}
                        isAnimationActive={true}
                        animationDuration={450}
                      >
                        {purposeShareData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3 text-xs flex-1">
                  {purposeShareData.map((d, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-[2px]" style={{ backgroundColor: d.color }} />
                        <span className="font-medium text-[#3a404a]">{d.name}</span>
                      </div>
                      <span className="font-mono font-bold text-[#23272e]">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-[3px] border border-[#cfd5df] border-t-4 border-t-[#e0a82e] p-6 shadow-xs text-xs space-y-4">
            <h2 className="text-sm font-semibold text-[#23272e] uppercase tracking-[0.08em]">
              Campus Auditability &amp; Governance
            </h2>
            <p className="text-[#3a404a] leading-relaxed">
              Every equipment activation in Yantrz is linked to a cryptographic SHA-256 hash block for verifiable safety checks and supervisor approvals.
            </p>

            <div className="bg-[#f8f9fa] p-4 rounded-[3px] border border-[#e2e5ea] space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-medium text-[#3a404a]">Audit Blocks Signed:</span>
                <span className="font-mono font-bold text-[#23272e]">{auditLogs.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-[#3a404a]">Certificates Approved:</span>
                <span className="font-mono font-bold text-[#15803d]">
                  {approvedCertsCount} / {certificates.length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-[#3a404a]">Incidents Resolved:</span>
                <span className="font-mono font-bold text-[#23272e]">
                  {resolvedIncidentsCount} / {incidents.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
