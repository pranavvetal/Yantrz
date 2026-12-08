// ============================================================
// Yantrz — Dynamically Loaded Analytics Charts (Recharts)
// ============================================================

"use client";

import React from 'react';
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

export interface UtilisationDatum {
  name: string;
  utilization: number;
  bookedHours: number;
  bookingsCount: number;
}

export interface StatusDatum {
  status: string;
  count: number;
}

export interface PurposeDatum {
  name: string;
  value: number;
  color: string;
}

interface InsightsChartsProps {
  utilisationData: UtilisationDatum[];
  statusBreakdownData: StatusDatum[];
  purposeShareData: PurposeDatum[];
  totalBookings: number;
  auditLogsCount: number;
  approvedCertsCount: number;
  totalCertificatesCount: number;
  resolvedIncidentsCount: number;
  totalIncidentsCount: number;
}

export function InsightsCharts({
  utilisationData,
  statusBreakdownData,
  purposeShareData,
  totalBookings,
  auditLogsCount,
  approvedCertsCount,
  totalCertificatesCount,
  resolvedIncidentsCount,
  totalIncidentsCount,
}: InsightsChartsProps) {
  return (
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

        {totalBookings === 0 ? (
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
            <span className="font-mono font-bold text-[#23272e]">{auditLogsCount}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="font-medium text-[#3a404a]">Certificates Approved:</span>
            <span className="font-mono font-bold text-[#15803d]">
              {approvedCertsCount} / {totalCertificatesCount}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="font-medium text-[#3a404a]">Incidents Resolved:</span>
            <span className="font-mono font-bold text-[#23272e]">
              {resolvedIncidentsCount} / {totalIncidentsCount}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
