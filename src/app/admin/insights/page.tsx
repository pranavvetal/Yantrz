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

export default function InsightsPage() {
  const { resources, bookings, waitlist, incidents, auditLogs, certificates, isMounted } = useAppContext();

  // 1. Live Utilisation Data per Resource
  const utilisationData = useMemo(() => {
    return resources.map((r) => {
      const rBookings = bookings.filter((b) => b.resource_id === r.id);
      const bookedHours = rBookings.reduce((sum, b) => {
        const hrs = (new Date(b.end_time).getTime() - new Date(b.start_time).getTime()) / 3600000;
        return sum + (Number.isFinite(hrs) && hrs > 0 ? hrs : 0);
      }, 0);
      const totalAvailableHours = 12 * 7; // 84 hrs/week
      const utilPercent = Math.min(100, Math.round((bookedHours / totalAvailableHours) * 100));

      return {
        name: r.name.split(' ').slice(0, 2).join(' '),
        utilization: utilPercent,
        bookedHours: Math.round(bookedHours * 10) / 10,
        bookingsCount: rBookings.length,
      };
    });
  }, [resources, bookings]);

  // 2. Live Bookings by Purpose Type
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
      { name: 'Course Projects', value: counts.course_project, color: '#4f46e5' },
      { name: 'Academic Research', value: counts.research, color: '#06b6d4' },
      { name: 'Startup Prototypes', value: counts.startup_prototype, color: '#8b5cf6' },
      { name: 'General / Casual', value: counts.casual_use, color: '#10b981' },
    ];
  }, [bookings]);

  // 3. Live Booking Status Breakdown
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

  const approvedCertsCount = certificates.filter((c) => c.status === 'approved').length;
  const resolvedIncidentsCount = incidents.filter((i) => i.status === 'resolved').length;

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full flex-1">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-800 border border-indigo-200 px-3 py-1 rounded-full text-xs font-semibold mb-2">
              <span>Campus Resource Utilization Telemetry</span>
              <span>•</span>
              <span>Live System Metrics</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Yantrz System Insights &amp; Utilization Analytics
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Live metrics computed directly from active reservations, equipment catalog, waitlists, and the audit ledger.
            </p>
          </div>

          <div className="bg-white px-4 py-2 rounded-2xl border border-slate-200 text-xs">
            <span className="text-slate-400 block font-bold uppercase text-[9px]">Active Fleet</span>
            <span className="text-xl font-black text-emerald-600">
              {resources.filter((r) => r.status === 'available').length} / {resources.length}
            </span>
            <span className="text-slate-400 text-[10px] block">Operational assets</span>
          </div>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Booked Hours
            </span>
            <span className="text-2xl font-black text-indigo-900 mt-1 block">{totalBookedHours} hrs</span>
            <span className="text-[11px] text-slate-500">{bookings.length} total reservations</span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Audit Blocks Signed
            </span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">{auditLogs.length}</span>
            <span className="text-[11px] text-slate-500">SHA-256 chained entries</span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Active Waitlist
            </span>
            <span className="text-2xl font-black text-purple-700 mt-1 block">{waitlist.length} entries</span>
            <span className="text-[11px] text-slate-500">Auto-promoted on cancel</span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Incident Rate
            </span>
            <span className="text-2xl font-black text-rose-600 mt-1 block">
              {bookings.length > 0 ? ((incidents.length / bookings.length) * 100).toFixed(1) : '0.0'}%
            </span>
            <span className="text-[11px] text-slate-500">{incidents.length} total incidents</span>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          {/* Chart 1: Equipment Utilization % */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-1">
              Resource Utilization Rate (%)
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              Percentage of 84-hour weekly capacity booked per listed asset.
            </p>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={utilisationData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="utilization" fill="#4f46e5" radius={[8, 8, 0, 0]} name="Utilization %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Booking Status Breakdown */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-1">
              Booking Lifecycle Breakdown
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              Live count of reservations by current workflow state.
            </p>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusBreakdownData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#059669" radius={[8, 8, 0, 0]} name="Reservations" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Fair Allocation Distribution Pie */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-1">
              Reservations by Purpose Type
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Live distribution across academic courses, research, startups, and general use.
            </p>

            {bookings.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400">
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
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />
                        <span className="font-semibold text-slate-700">{d.name}</span>
                      </div>
                      <span className="font-black text-slate-900">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Institutional Compliance Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs text-xs space-y-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">
              Campus Auditability &amp; Governance
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Every equipment activation in Yantrz is linked to a cryptographic SHA-256 hash block for verifiable safety checks and supervisor approvals.
            </p>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-700">Audit Blocks Signed:</span>
                <span className="font-mono font-bold text-slate-900">{auditLogs.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-700">Certificates Approved:</span>
                <span className="font-bold text-emerald-600">
                  {approvedCertsCount} / {certificates.length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-700">Incidents Resolved:</span>
                <span className="font-bold text-slate-900">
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
