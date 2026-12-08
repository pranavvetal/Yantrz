// ============================================================
// Yantrz — Owner & Manager Operational Dashboard
// ============================================================

"use client";

import React, { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';
import { Booking, Resource, getErrorMessage } from '@/lib/types';
import { can } from '@/lib/permissions';

export default function OwnerDashboard() {
  const router = useRouter();
  const {
    currentUser,
    resources,
    bookings,
    users,
    userBadges,
    badges,
    approveBooking,
    rejectBooking,
    waitlistBooking,
    updateResourceStatus,
    updateResource,
    deleteResource,
    logAudit,
    isMounted,
  } = useAppContext();

  const [activeTab, setActiveTab] = useState<'pending' | 'sessions' | 'fleet'>('pending');

  // Decision Modal State
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [decisionAction, setDecisionAction] = useState<'approve' | 'reject' | 'waitlist' | null>(null);
  const [decisionReason, setDecisionReason] = useState('');
  const [isOverride, setIsOverride] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Maintenance Status Modal State
  const [maintenanceResource, setMaintenanceResource] = useState<Resource | null>(null);
  const [targetStatus, setTargetStatus] = useState<'available' | 'maintenance' | 'retired'>('maintenance');
  const [statusReason, setStatusReason] = useState('');

  // Manager filter: Owners see resources they own; managers see resources assigned to them
  const myResources = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return resources;
    if (currentUser.role === 'manager') {
      return resources.filter((r) => r.manager_id === currentUser.id || !r.manager_id);
    }
    return resources.filter((r) => r.owner_id === currentUser.id);
  }, [resources, currentUser]);

  const myResourceIds = useMemo(() => myResources.map((r) => r.id), [myResources]);

  // Bookings for owner resources
  const pendingRequests = useMemo(() => {
    return bookings.filter(
      (b) => myResourceIds.includes(b.resource_id) && b.status === 'pending'
    );
  }, [bookings, myResourceIds]);

  const activeSessions = useMemo(() => {
    return bookings.filter(
      (b) => myResourceIds.includes(b.resource_id) && ['checked_in', 'overdue'].includes(b.status)
    );
  }, [bookings, myResourceIds]);

  // Handle Decision
  const handleConfirmDecision = async () => {
    if (!selectedBooking || !decisionAction) return;
    if (!decisionReason.trim()) {
      toast.error('A written reason is required for accountability and audit logging.');
      return;
    }

    setIsProcessing(true);
    try {
      if (decisionAction === 'approve') {
        await approveBooking(selectedBooking.id, decisionReason);
        if (isOverride) {
          await logAudit(
            'OVERRIDE_DECISION',
            'booking',
            selectedBooking.id,
            `Owner override decision executed by ${currentUser?.full_name}: ${decisionReason}`,
            { override: true, reason: decisionReason }
          );
        }
        setActionNotice(`Booking for ${selectedBooking.id} approved successfully!`);
      } else if (decisionAction === 'reject') {
        await rejectBooking(selectedBooking.id, decisionReason);
        setActionNotice(`Booking for ${selectedBooking.id} declined.`);
      } else if (decisionAction === 'waitlist') {
        await waitlistBooking(selectedBooking.id, decisionReason);
        setActionNotice(`Booking for ${selectedBooking.id} moved to waitlist.`);
      }

      setSelectedBooking(null);
      setDecisionAction(null);
      setDecisionReason('');
      setIsOverride(false);
      setTimeout(() => setActionNotice(null), 4000);
    } catch (err: unknown) {
      toast.error(`Decision error: ${getErrorMessage(err)}`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Fleet Status Change
  const handleConfirmFleetStatus = async () => {
    if (!maintenanceResource) return;
    try {
      await updateResourceStatus(maintenanceResource.id, targetStatus, statusReason);
      setActionNotice(
        `Fleet status for ${maintenanceResource.name} updated to ${targetStatus}. Affected users notified.`
      );
      setMaintenanceResource(null);
      setStatusReason('');
      setTimeout(() => setActionNotice(null), 4000);
    } catch (err: unknown) {
      toast.error(`Status error: ${getErrorMessage(err)}`);
    }
  };

  // Close modals on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedBooking(null);
        setDecisionAction(null);
        setMaintenanceResource(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
      <header className="bg-[#d8dce3] border-b border-[#c2c8d2] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="animate-fade-up flex items-center gap-2.5">
              <span className="w-6 h-[2px] bg-[#e0a82e] inline-block shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3a404a]">
                EQUIPMENT DIRECTOR PORTAL • {currentUser?.full_name} ({currentUser?.role})
              </span>
            </div>
            <h1 className="animate-fade-up font-serif text-3xl font-semibold text-[#23272e]">
              Lab Management &amp; Review Queue.
            </h1>
            <p className="animate-fade-up text-xs sm:text-sm text-[#3a404a]">
              Review booking requests with written audit justifications, control fleet availability, and manage Supervisor PINs.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push('/owner/resources/new')}
              className="btn-press px-4 py-2.5 bg-[#23272e] hover:bg-[#171a1f] text-white rounded-[3px] text-xs font-semibold"
            >
              + List New Asset
            </button>
            <button
              type="button"
              onClick={() => router.push('/owner/incidents')}
              className="btn-press px-4 py-2.5 bg-white hover:bg-[#f8f9fa] text-[#23272e] border border-[#c5cbd5] rounded-[3px] text-xs font-semibold"
            >
              Open Incidents
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {/* Action Notice */}
        {actionNotice && (
          <div className="animate-fade-up mb-6 p-4 bg-white border border-[#15803d] border-l-4 border-l-[#15803d] rounded-[3px] text-[#23272e] text-xs font-semibold shadow-xs flex items-center gap-2">
            <span className="text-[#15803d]">✓</span> {actionNotice}
          </div>
        )}

        {/* KPI Snapshot Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="editorial-card p-5">
            <span className="text-[10px] font-semibold text-[#4b5360] uppercase tracking-[0.1em] block">
              Pending Review
            </span>
            <span className="font-serif text-2xl font-bold text-[#23272e] mt-1 block">
              {pendingRequests.length}
            </span>
            <span className="text-[11px] text-[#454c57]">Requires owner sign-off</span>
          </div>

          <div className="editorial-card p-5">
            <span className="text-[10px] font-semibold text-[#4b5360] uppercase tracking-[0.1em] block">
              Active Sessions
            </span>
            <span className="font-serif text-2xl font-bold text-[#23272e] mt-1 block">
              {activeSessions.length}
            </span>
            <span className="text-[11px] text-[#454c57]">In physical lab use</span>
          </div>

          <div className="editorial-card p-5">
            <span className="text-[10px] font-semibold text-[#4b5360] uppercase tracking-[0.1em] block">
              Managed Assets
            </span>
            <span className="font-serif text-2xl font-bold text-[#23272e] mt-1 block">
              {myResources.length}
            </span>
            <span className="text-[11px] text-[#454c57]">In campus inventory</span>
          </div>

          <div className="editorial-card p-5">
            <span className="text-[10px] font-semibold text-[#4b5360] uppercase tracking-[0.1em] block">
              Overdue Flagged
            </span>
            <span className="font-serif text-2xl font-bold text-[#991b1b] mt-1 block">
              {activeSessions.filter((b) => b.status === 'overdue').length}
            </span>
            <span className="text-[11px] text-[#454c57]">Escalated holding</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#cfd5df] mt-8 scrollbar-none">
          {[
            { id: 'pending', label: 'Review Queue', count: pendingRequests.length },
            { id: 'sessions', label: 'Active Sessions & Overdue', count: activeSessions.length },
            { id: 'fleet', label: 'Fleet Control & Status', count: myResources.length },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3.5 py-2.5 text-xs whitespace-nowrap transition-colors flex items-center gap-2 border-b-2 ${
                  isActive
                    ? 'border-[#e0a82e] font-semibold text-[#23272e]'
                    : 'border-transparent font-medium text-[#4b5360] hover:text-[#23272e]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[3px] bg-white border border-[#cfd5df] text-[#23272e]">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Pending Review Queue */}
        {activeTab === 'pending' && (
          <div className="mt-6 space-y-4">
            {pendingRequests.length === 0 ? (
              <div className="bg-white rounded-[3px] border border-[#cfd5df] p-12 text-center text-xs text-[#525a66]">
                All booking requests for your equipment have been reviewed!
              </div>
            ) : (
              pendingRequests.map((req) => {
                const requester = users.find((u) => u.id === req.user_id);
                const res = resources.find((r) => r.id === req.resource_id);
                const reqBadges = userBadges
                  .filter((ub) => ub.user_id === req.user_id && ub.verified)
                  .map((ub) => badges.find((b) => b.id === ub.badge_id)?.name)
                  .filter(Boolean);

                return (
                  <div
                    key={req.id}
                    className="bg-white rounded-[3px] border border-[#cfd5df] p-6 shadow-xs flex flex-col lg:flex-row lg:items-start justify-between gap-6"
                  >
                    {/* Left: Requester Identity & Purpose */}
                    <div className="flex-1 space-y-3 text-xs">
                      <div className="flex items-center gap-3">
                        <Image
                          src={requester?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                          alt={requester?.full_name || 'Applicant avatar'}
                          width={40}
                          height={40}
                          className="w-10 h-10 rounded-full object-cover ring-2 ring-indigo-500/20"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold text-[#23272e]">{requester?.full_name}</h2>
                            <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                              {requester?.role}
                            </span>
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Tier {requester?.trust_tier}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#4b5360]">{requester?.email}</p>
                        </div>
                      </div>

                      {/* Equipment & Window */}
                      <div className="bg-[#f2f3f5] p-3.5 rounded-[3px] border border-[#e5e8ee] grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <span className="text-[10px] font-bold text-[#525a66] uppercase block">Equipment</span>
                          <span className="font-bold text-[#23272e]">{res?.name}</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-[#525a66] uppercase block">Window</span>
                          <span className="font-bold text-[#23272e]">
                            {new Date(req.start_time).toLocaleDateString([], { month: 'short', day: 'numeric' })}{' '}
                            • {new Date(req.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                            {new Date(req.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      {/* Purpose */}
                      <div>
                        <span className="text-[10px] font-bold text-[#525a66] uppercase block mb-1">
                          Purpose ({req.purpose_type.replace('_', ' ')})
                        </span>
                        <p className="text-slate-700 bg-white p-3 rounded-[3px] border border-[#cfd5df] italic">
                          &ldquo;{req.purpose}&rdquo;
                        </p>
                      </div>

                      {/* Verified Badges Held */}
                      <div>
                        <span className="text-[10px] font-bold text-[#525a66] uppercase block mb-1">
                          Applicant Badges Held
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {reqBadges.map((bName, idx) => (
                            <span
                              key={idx}
                              className="bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-md border border-emerald-200"
                            >
                              ✓ {bName}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Middle: Quota & Standing Summary */}
                    <div className="w-full lg:w-72 bg-[#f2f3f5] p-4 rounded-[3px] border border-[#cfd5df] text-xs space-y-2">
                      <div className="flex justify-between items-center font-bold text-[#23272e] pb-2 border-b border-[#cfd5df]">
                        <span>Applicant Standing</span>
                        <span className="text-xs font-bold text-emerald-700">Tier {requester?.trust_tier ?? 0}</span>
                      </div>
                      <div className="text-[11px] text-[#3a404a] space-y-1">
                        <div className="flex justify-between">
                          <span>• Purpose:</span>
                          <span className="font-semibold capitalize">{req.purpose_type.replace('_', ' ')}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>• Weekly Usage:</span>
                          <span>{requester?.weekly_booked_hours ?? 0} / 30 hrs</span>
                        </div>
                        <div className="flex justify-between">
                          <span>• On-Time Returns:</span>
                          <span>{requester?.on_time_returns ?? 0}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>• No-Show History:</span>
                          <span>{requester?.no_show_count ?? 0}</span>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-[#cfd5df]">
                        <span className="text-[10px] font-bold text-emerald-800 block">Status:</span>
                        <span className="text-[11px] text-slate-700 font-medium leading-relaxed block">
                          Prerequisites verified, within daily &amp; weekly quotas.
                        </span>
                      </div>
                    </div>

                    {/* Right: Decision Actions */}
                    <div className="flex flex-col gap-2 min-w-[160px] self-center sm:self-auto">
                      <button
                        onClick={() => {
                          setSelectedBooking(req);
                          setDecisionAction('approve');
                          setDecisionReason('Prerequisites verified and academic milestone timeline confirmed.');
                        }}
                        className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-[3px] text-xs transition shadow-sm text-center"
                      >
                        Approve Reservation
                      </button>

                      <button
                        onClick={() => {
                          setSelectedBooking(req);
                          setDecisionAction('reject');
                          setDecisionReason('Equipment capacity reserved for departmental examination.');
                        }}
                        className="py-2 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-[3px] text-xs transition text-center"
                      >
                        Decline Request
                      </button>

                      <button
                        onClick={() => {
                          setSelectedBooking(req);
                          setDecisionAction('waitlist');
                          setDecisionReason('Prioritizing senior capstone project deadline.');
                        }}
                        className="py-2 px-4 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-bold rounded-[3px] text-xs transition text-center"
                      >
                        Move to Waitlist
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: Active Sessions & Overdue */}
        {activeTab === 'sessions' && (
          <div className="mt-6 space-y-4">
            {activeSessions.length === 0 ? (
              <div className="bg-white rounded-[3px] border border-[#cfd5df] p-12 text-center text-xs text-[#525a66]">
                No active or overdue sessions currently running.
              </div>
            ) : (
              activeSessions.map((session) => {
                const user = users.find((u) => u.id === session.user_id);
                const res = resources.find((r) => r.id === session.resource_id);

                return (
                  <div
                    key={session.id}
                    className={`bg-white rounded-[3px] border p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 text-xs ${
                      session.status === 'overdue' ? 'border-rose-300 bg-rose-50/20' : 'border-[#cfd5df]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#23272e] text-sm">{res?.name}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            session.status === 'overdue'
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {session.status}
                        </span>
                      </div>
                      <p className="text-[#4b5360] mt-1">
                        In custody of <strong>{user?.full_name}</strong> ({user?.email})
                      </p>
                      <p className="text-[#4b5360]">
                        Scheduled Return: <strong>{new Date(session.end_time).toLocaleTimeString()}</strong>
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => router.push(`/bookings/${session.id}`)}
                        className="px-3.5 py-2 border border-slate-300 rounded-[3px] font-bold hover:bg-[#f2f3f5]"
                      >
                        Session Timeline
                      </button>
                      <button
                        onClick={() => router.push('/owner/incidents')}
                        className="px-3.5 py-2 bg-rose-600 text-white rounded-[3px] font-bold hover:bg-rose-700"
                      >
                        File Incident
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: Fleet Control */}
        {activeTab === 'fleet' && (
          <div className="mt-6 space-y-4">
            {myResources.map((res) => (
              <div
                key={res.id}
                className="bg-white rounded-[3px] border border-[#cfd5df] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-[#23272e]">{res.name}</span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                        res.status === 'available'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {res.status}
                    </span>
                  </div>
                  <p className="text-[#4b5360] mt-0.5">{res.location} • ₹{res.hourly_rate}/hr</p>
                  {res.requires_supervisor && (
                    <div className="mt-2 inline-flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1 rounded-[3px] text-[11px] text-amber-900">
                      <span>Supervisor Check-in PIN:</span>
                      <span className="font-mono font-black tracking-widest">{res.supervisor_pin || 'Not Set'}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const newPin = String(Math.floor(1000 + Math.random() * 9000));
                          await updateResource(res.id, { supervisor_pin: newPin });
                          setActionNotice(`Updated Supervisor PIN for ${res.name} to ${newPin}.`);
                          setTimeout(() => setActionNotice(null), 4000);
                        }}
                        className="text-[#23272e] font-bold hover:underline ml-1"
                      >
                        Rotate PIN
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => router.push(`/resources/${res.id}/qr`)}
                    className="px-4 py-2 bg-[#23272e] text-white rounded-[3px] font-bold hover:bg-[#3a404a] transition"
                  >
                    QR Placard
                  </button>

                  <button
                    onClick={() => {
                      setMaintenanceResource(res);
                      setTargetStatus(res.status === 'available' ? 'maintenance' : 'available');
                      setStatusReason(res.status === 'available' ? 'Scheduled optical recalibration.' : 'Maintenance complete.');
                    }}
                    className="px-4 py-2 border border-slate-300 rounded-[3px] font-bold text-slate-700 hover:bg-[#f2f3f5] transition"
                  >
                    Set {res.status === 'available' ? 'Maintenance' : 'Available'}
                  </button>

                  <button
                    onClick={() => router.push(`/owner/resources/${res.id}/edit`)}
                    className="px-4 py-2 bg-[#f2f3f5] text-[#23272e] border border-[#c5cbd5] rounded-[3px] font-bold hover:bg-indigo-100 transition"
                  >
                    Edit
                  </button>

                  <button
                    onClick={async () => {
                      if (confirm(`Are you sure you want to delete ${res.name}?`)) {
                        await deleteResource(res.id);
                        setActionNotice(`${res.name} deleted.`);
                        setTimeout(() => setActionNotice(null), 4000);
                      }
                    }}
                    className="px-4 py-2 bg-rose-50 text-rose-700 rounded-[3px] font-bold hover:bg-rose-100 transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Review Decision Modal */}
        {selectedBooking && decisionAction && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Review reservation decision"
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          >
            <div className="bg-white rounded-[3px] p-6 max-w-lg w-full shadow-2xl space-y-4 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-[#e5e8ee]">
                <h3 className="text-base font-bold text-[#23272e] capitalize">
                  {decisionAction} Reservation Request
                </h3>
                <span className="text-[#525a66] font-mono text-[10px]">{selectedBooking.id}</span>
              </div>

              <p className="text-[#3a404a] leading-relaxed">
                Provide an explicit reason for this action. Every decision is written to the cryptographic audit trail and communicated to the applicant with full transparency.
              </p>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Written Explanation / Decision Note *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Enter specific justification for audit record..."
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  className="w-full bg-[#f2f3f5] border border-[#cfd5df] rounded-[3px] p-2.5 text-[#23272e] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Engine Override Checkbox */}
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={isOverride}
                  onChange={(e) => setIsOverride(e.target.checked)}
                  className="w-4 h-4 text-[#23272e] rounded border-slate-300"
                />
                <span className="font-semibold text-slate-700 text-[11px]">
                  Flag as Engine Override (Logs OVERRIDE_DECISION in audit trail)
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#e5e8ee]">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBooking(null);
                    setDecisionAction(null);
                  }}
                  className="px-4 py-2 border border-[#cfd5df] rounded-[3px] font-bold text-[#3a404a] hover:bg-[#f2f3f5]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isProcessing || !decisionReason.trim()}
                  onClick={handleConfirmDecision}
                  className={`px-5 py-2 text-white rounded-[3px] font-bold transition ${
                    decisionAction === 'approve'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : decisionAction === 'reject'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-[#e0a82e] hover:bg-[#c48f1e] text-[#23272e]'
                  }`}
                >
                  {isProcessing ? 'Recording...' : `Confirm ${decisionAction}`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Fleet Maintenance Modal */}
        {maintenanceResource && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Change fleet status"
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          >
            <div className="bg-white rounded-[3px] p-6 max-w-md w-full shadow-2xl space-y-4 text-xs">
              <h3 className="text-base font-bold text-[#23272e]">
                Change Fleet Status: {maintenanceResource.name}
              </h3>
              <div>
                <label htmlFor="target-fleet-status" className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Target State
                </label>
                <select
                  id="target-fleet-status"
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as 'available' | 'maintenance' | 'retired')}
                  className="w-full bg-[#f2f3f5] border border-[#cfd5df] rounded-[3px] p-2.5 font-bold cursor-pointer"
                >
                  <option value="available">Available (Operational)</option>
                  <option value="maintenance">Maintenance (Scheduled Calibration)</option>
                  <option value="retired">Retired (Decommissioned)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Reason for Status Change
                </label>
                <textarea
                  rows={2}
                  required
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="e.g. Laser diode replacement and chiller fluid change..."
                  className="w-full bg-[#f2f3f5] border border-[#cfd5df] rounded-[3px] p-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMaintenanceResource(null)}
                  className="px-4 py-2 border border-[#cfd5df] rounded-[3px] font-bold text-[#3a404a] hover:bg-[#f2f3f5]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmFleetStatus}
                  className="px-4 py-2 bg-[#23272e] hover:bg-[#171a1f] text-white rounded-[3px] font-bold transition"
                >
                  Update Fleet State
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
