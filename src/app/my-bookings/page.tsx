// ============================================================
// Yantrz — My Bookings & Waitlist Management
// ============================================================

"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { MapPin, ArrowRight } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';
import { BookingStatus, getErrorMessage } from '@/lib/types';

export default function MyBookingsPage() {
  const router = useRouter();
  const {
    currentUser,
    bookings,
    resources,
    cancelBooking,
    isMounted,
  } = useAppContext();

  const [activeTab, setActiveTab] = useState<
    'upcoming' | 'waitlisted' | 'active' | 'past' | 'cancelled'
  >('upcoming');

  const [cancelModalId, setCancelModalId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  const userBookings = useMemo(() => {
    return bookings.filter((b) => b.user_id === currentUser?.id);
  }, [bookings, currentUser]);

  const filteredBookings = useMemo(() => {
    switch (activeTab) {
      case 'upcoming':
        return userBookings.filter((b) => ['pending', 'approved'].includes(b.status));
      case 'waitlisted':
        return userBookings.filter((b) => b.status === 'waitlisted');
      case 'active':
        return userBookings.filter((b) => ['checked_in', 'overdue'].includes(b.status));
      case 'past':
        return userBookings.filter((b) => ['returned', 'rejected'].includes(b.status));
      case 'cancelled':
        return userBookings.filter((b) => b.status === 'cancelled');
      default:
        return userBookings;
    }
  }, [userBookings, activeTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCancelModalId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleConfirmCancel = async () => {
    if (!cancelModalId) return;
    setIsCancelling(true);
    try {
      await cancelBooking(cancelModalId, cancelReason || 'User requested cancellation');
      setCancelModalId(null);
      setCancelReason('');
    } catch (err: unknown) {
      toast.error(`Error cancelling booking: ${getErrorMessage(err)}`);
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusBadge = (status: BookingStatus) => {
    const config: Record<string, { label: string; cls: string }> = {
      pending: { label: 'Pending Review', cls: 'bg-[#fef7e6] border-[#e0a82e] text-[#7c5608]' },
      approved: { label: 'Approved', cls: 'bg-[#f0fdf4] border-[#bbf7d0] text-[#15803d]' },
      checked_in: { label: 'Active (Checked In)', cls: 'bg-[#23272e] border-[#23272e] text-white' },
      overdue: { label: 'Overdue', cls: 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]' },
      returned: { label: 'Returned & Closed', cls: 'bg-[#f2f3f5] border-[#c5cbd5] text-[#23272e]' },
      rejected: { label: 'Declined', cls: 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]' },
      waitlisted: { label: 'On Waitlist', cls: 'bg-[#fef7e6] border-[#e0a82e] text-[#7c5608]' },
      cancelled: { label: 'Cancelled', cls: 'bg-[#f8f9fa] border-[#e2e5ea] text-[#525a66]' },
    };

    const c = config[status] || { label: status, cls: 'bg-[#f2f3f5] border-[#c5cbd5] text-[#23272e]' };

    return (
      <span className={`px-2.5 py-0.5 rounded-[3px] text-[10px] font-semibold uppercase tracking-wider border ${c.cls}`}>
        {c.label}
      </span>
    );
  };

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
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="animate-fade-up flex items-center gap-2.5">
              <span className="w-6 h-[2px] bg-[#e0a82e] inline-block shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3a404a]">
                RESERVATIONS &amp; WAITLIST
              </span>
            </div>
            <h1 className="animate-fade-up font-serif text-3xl font-semibold text-[#23272e]">
              My Reservations &amp; Waitlist.
            </h1>
            <p className="animate-fade-up text-xs sm:text-sm text-[#3a404a]">
              Track review status, FIFO waitlist placement, QR check-in access, and audit timelines.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push('/')}
            className="btn-press px-4 py-2.5 bg-[#23272e] hover:bg-[#171a1f] text-white rounded-[3px] text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto"
          >
            <span>Browse Equipment</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#e0a82e]" />
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {/* Tab Navigation */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#cfd5df] scrollbar-none">
          {[
            { id: 'upcoming', label: 'Upcoming / Pending', count: userBookings.filter((b) => ['pending', 'approved'].includes(b.status)).length },
            { id: 'waitlisted', label: 'Waitlist', count: userBookings.filter((b) => b.status === 'waitlisted').length },
            { id: 'active', label: 'Active Sessions', count: userBookings.filter((b) => ['checked_in', 'overdue'].includes(b.status)).length },
            { id: 'past', label: 'Completed', count: userBookings.filter((b) => ['returned', 'rejected'].includes(b.status)).length },
            { id: 'cancelled', label: 'Cancelled', count: userBookings.filter((b) => b.status === 'cancelled').length },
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

        {/* Bookings List */}
        <div className="mt-6 space-y-4">
          {filteredBookings.length === 0 ? (
            <div className="bg-white rounded-[3px] border border-[#cfd5df] p-10 text-center">
              <p className="text-sm text-[#3a404a]">
                No reservations found in the &ldquo;{activeTab}&rdquo; view.
              </p>
              <button
                type="button"
                onClick={() => router.push('/')}
                className="btn-press mt-4 px-4 py-2 bg-[#23272e] text-white rounded-[3px] text-xs font-semibold"
              >
                Explore Equipment
              </button>
            </div>
          ) : (
            filteredBookings.map((bk, idx) => {
              const res = resources.find((r) => r.id === bk.resource_id);

              return (
                <div
                  key={bk.id}
                  style={{ animationDelay: `${Math.min(idx * 50, 300)}ms` }}
                  className="editorial-card animate-fade-up p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                >
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      {getStatusBadge(bk.status)}
                      <span className="text-[11px] font-mono text-[#4b5360]">ID: {bk.id}</span>
                      {bk.status === 'waitlisted' && (
                        <span className="bg-[#fef7e6] text-[#7c5608] border border-[#e0a82e] text-[10px] font-semibold px-2 py-0.5 rounded-[3px]">
                          FIFO Waitlist
                        </span>
                      )}
                    </div>

                    <h2 className="font-serif text-xl font-semibold text-[#23272e]">
                      {res?.name || bk.resource_id}
                    </h2>
                    <p className="text-xs text-[#4b5360] flex items-center gap-1.5 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-[#525a66] shrink-0" strokeWidth={1.75} />
                      {res?.location || 'Campus Lab'}
                    </p>

                    <div className="mt-3 text-xs grid grid-cols-1 sm:grid-cols-2 gap-3 text-[#3a404a] bg-[#f8f9fa] p-3.5 rounded-[3px] border border-[#e2e5ea]">
                      <div>
                        <span className="text-[#4b5360] block font-semibold text-[10px] uppercase tracking-wider">
                          Reserved Slot
                        </span>
                        <span className="font-semibold text-[#23272e]">
                          {new Date(bk.start_time).toLocaleDateString([], {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          • {new Date(bk.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                          {new Date(bk.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#4b5360] block font-semibold text-[10px] uppercase tracking-wider">
                          Purpose ({bk.purpose_type.replace('_', ' ')})
                        </span>
                        <span className="text-[#23272e] italic truncate block">
                          &ldquo;{bk.purpose}&rdquo;
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 text-xs bg-[#f8f9fa] p-3 rounded-[3px] border border-[#e2e5ea] border-l-2 border-l-[#e0a82e]">
                      <div className="text-[11px] font-semibold text-[#23272e] mb-0.5">
                        Status Reason ({bk.explanation_code})
                      </div>
                      <p className="text-[11px] text-[#3a404a] leading-relaxed">
                        {bk.message}
                      </p>
                      {bk.decision_reason && (
                        <p className="text-[11px] text-[#15803d] font-semibold mt-1">
                          Owner Note: &ldquo;{bk.decision_reason}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Actions */}
                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2 items-stretch min-w-[210px]">
                    {bk.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() => router.push('/checkin')}
                        className="btn-press py-2.5 px-4 bg-[#15803d] hover:bg-[#166534] text-white rounded-[3px] text-xs font-semibold text-center"
                      >
                        Start QR Check-in →
                      </button>
                    )}

                    {(bk.status === 'checked_in' || bk.status === 'overdue') && (
                      <button
                        type="button"
                        onClick={() => router.push('/return')}
                        className="btn-press py-2.5 px-4 bg-[#23272e] hover:bg-[#171a1f] text-white rounded-[3px] text-xs font-semibold text-center"
                      >
                        Return Inspection →
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => router.push(`/bookings/${bk.id}`)}
                      className="btn-press py-2 px-4 bg-white hover:bg-[#f8f9fa] text-[#23272e] border border-[#c5cbd5] rounded-[3px] text-xs font-semibold text-center"
                    >
                      Audit Trail &amp; Timeline
                    </button>

                    {['pending', 'approved', 'waitlisted'].includes(bk.status) && (
                      <button
                        type="button"
                        onClick={() => setCancelModalId(bk.id)}
                        className="btn-press py-2 px-4 text-[#991b1b] hover:bg-[#fef2f2] border border-[#fecaca] rounded-[3px] text-xs font-semibold text-center"
                      >
                        {bk.status === 'waitlisted' ? 'Leave Waitlist' : 'Cancel Booking'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Cancellation Confirmation Modal */}
        {cancelModalId && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm booking cancellation"
            className="fixed inset-0 bg-[#23272e]/60 flex items-center justify-center p-4 z-50"
          >
            <div className="animate-fade-up bg-white border border-[#c5cbd5] border-t-4 border-t-[#e0a82e] rounded-[3px] p-6 max-w-md w-full shadow-xl space-y-4 text-xs">
              <h3 className="font-serif text-lg font-semibold text-[#23272e]">
                Confirm Cancellation.
              </h3>
              <p className="text-[#3a404a] leading-relaxed">
                Cancelling frees the time slot and immediately promotes the next applicant on the FIFO waitlist.
              </p>
              <div>
                <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                  Reason for Cancellation
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Schedule conflict with lab session..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 text-[#23272e]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCancelModalId(null)}
                  className="btn-press px-4 py-2 border border-[#c5cbd5] rounded-[3px] text-[#23272e] font-semibold hover:bg-[#f8f9fa]"
                >
                  Keep Booking
                </button>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={handleConfirmCancel}
                  className="btn-press px-4 py-2 bg-[#991b1b] hover:bg-[#7f1d1d] text-white rounded-[3px] font-semibold"
                >
                  {isCancelling ? 'Cancelling...' : 'Confirm Cancel'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
