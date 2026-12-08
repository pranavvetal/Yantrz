// ============================================================
// Yantrz — Incident Management, Delays & Penalties
// ============================================================

"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Clock, Check, AlertTriangle, Plus, X } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';
import { runOverdueCheck } from '@/lib/overdue';
import { Incident, IncidentType, IncidentSeverity, IncidentStatus, getErrorMessage } from '@/lib/types';
import { can } from '@/lib/permissions';

export default function IncidentsPage() {
  const router = useRouter();
  const {
    currentUser,
    incidents,
    bookings,
    users,
    reportIncident,
    resolveIncident,
    refreshDB,
    logAudit,
    isMounted,
  } = useAppContext();

  const [activeTab, setActiveTab] = useState<'open' | 'under_review' | 'resolved'>('open');
  const [notice, setNotice] = useState<string | null>(null);

  // New Incident Modal
  const [showReportModal, setShowReportModal] = useState(false);
  const [newBookingId, setNewBookingId] = useState('');
  const [newType, setNewType] = useState<IncidentType>('damage');
  const [newSeverity, setNewSeverity] = useState<IncidentSeverity>('medium');
  const [newDescription, setNewDescription] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // Resolution Modal
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [resolutionType, setResolutionType] = useState<'warning' | 'deduction' | 'suspension' | 'no_action'>('warning');
  const [penaltyText, setPenaltyText] = useState('Official written safety warning added to user file.');
  const [isResolving, setIsResolving] = useState(false);

  const filteredIncidents = incidents.filter((inc) => inc.status === activeTab);

  const handleRunOverdueScan = async () => {
    const res = await runOverdueCheck();
    refreshDB();
    setNotice(
      `Overdue scan completed: ${res.checkedCount} sessions inspected, ${res.newlyOverdue.length} flagged overdue, ${res.notificationsSent} alerts dispatched.`
    );
    setTimeout(() => setNotice(null), 5000);
  };

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setIsSubmittingReport(true);

    try {
      await reportIncident({
        booking_id: newBookingId || 'bk-general',
        reporter_id: currentUser.id,
        type: newType,
        severity: newSeverity,
        status: 'open',
        description: newDescription,
        photos: newPhotoUrl ? [newPhotoUrl] : [],
        penalty_confirmed: false,
        appeal_filed: false,
      });

      setShowReportModal(false);
      setNewDescription('');
      setNewPhotoUrl('');
      setNotice('New incident reported and dispatched to facility supervisor queue.');
      setTimeout(() => setNotice(null), 4000);
    } catch (err: unknown) {
      toast.error(`Error creating incident: ${getErrorMessage(err)}`);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleConfirmResolution = async () => {
    if (!selectedIncident) return;
    setIsResolving(true);

    try {
      const summary = `Resolved via ${resolutionType}: ${penaltyText}`;
      // Manager/Admin confirms penalty proposal
      const confirmed = can(currentUser, 'confirm_penalty');

      await resolveIncident(selectedIncident.id, summary, confirmed);
      setSelectedIncident(null);
      setNotice(`Incident ${selectedIncident.id} resolved. Decision logged with human confirmation.`);
      setTimeout(() => setNotice(null), 4000);
    } catch (err: unknown) {
      toast.error(`Resolution error: ${getErrorMessage(err)}`);
    } finally {
      setIsResolving(false);
    }
  };

  const handleFileAppeal = async (incident: Incident) => {
    try {
      await logAudit(
        'APPEAL_FILED',
        'incident',
        incident.id,
        `User ${currentUser?.full_name} filed formal appeal against penalty proposal. Reassigned to System Admin.`,
        { incident_id: incident.id, appellant: currentUser?.id }
      );
      setNotice(`Appeal filed for incident ${incident.id}. Escalated to System Admin for secondary review.`);
      refreshDB();
      setTimeout(() => setNotice(null), 4000);
    } catch (err: unknown) {
      toast.error(`Appeal error: ${getErrorMessage(err)}`);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowReportModal(false);
        setSelectedIncident(null);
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
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="animate-fade-up flex items-center gap-2.5">
              <span className="w-6 h-[2px] bg-[#e0a82e] inline-block shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3a404a]">
                ACCOUNTABILITY &amp; HUMAN OVERSIGHT
              </span>
            </div>
            <h1 className="animate-fade-up font-serif text-3xl font-semibold text-[#23272e]">
              Incidents, Delays &amp; Penalty Review.
            </h1>
            <p className="animate-fade-up text-xs sm:text-sm text-[#3a404a]">
              Investigate hardware damage, late returns, and misuse. Every penalty requires human confirmation and preserves appeal rights.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRunOverdueScan}
              className="btn-press px-4 py-2.5 bg-white hover:bg-[#f8f9fa] text-[#23272e] border border-[#c5cbd5] rounded-[3px] text-xs font-semibold flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-[#9a6b0d]" strokeWidth={2} />
              <span>Run Overdue Check</span>
            </button>
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="btn-press px-4 py-2.5 bg-[#23272e] hover:bg-[#171a1f] text-white rounded-[3px] text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-[#e0a82e]" strokeWidth={2} />
              <span>File Incident Report</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {notice && (
          <div className="animate-fade-up mb-6 p-4 bg-white border border-[#15803d] border-l-4 border-l-[#15803d] rounded-[3px] text-[#23272e] text-xs font-semibold shadow-xs flex items-center gap-2">
            <Check className="w-4 h-4 text-[#15803d] shrink-0" strokeWidth={2.25} />
            <span>{notice}</span>
          </div>
        )}

        {/* Status Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#cfd5df] scrollbar-none">
          {[
            { id: 'open', label: 'Open Incidents', count: incidents.filter((i) => i.status === 'open').length },
            { id: 'under_review', label: 'Under Review / Appealed', count: incidents.filter((i) => i.status === 'under_review').length },
            { id: 'resolved', label: 'Resolved History', count: incidents.filter((i) => i.status === 'resolved').length },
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

        {/* Incidents List */}
        <div className="mt-6 space-y-4">
          {filteredIncidents.length === 0 ? (
            <div className="bg-white rounded-[3px] border border-[#cfd5df] p-10 text-center">
              <p className="text-sm text-[#3a404a]">
                No incidents in the &ldquo;{activeTab.replace('_', ' ')}&rdquo; queue.
              </p>
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="btn-press mt-4 px-4 py-2 bg-[#23272e] text-white rounded-[3px] text-xs font-semibold"
              >
                File Incident Report
              </button>
            </div>
          ) : (
            filteredIncidents.map((inc, idx) => {
              const reporter = users.find((u) => u.id === inc.reporter_id);

              return (
                <div
                  key={inc.id}
                  style={{ animationDelay: `${Math.min(idx * 50, 300)}ms` }}
                  className="editorial-card animate-fade-up p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-6"
                >
                  <div className="flex-1 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="bg-[#fef2f2] text-[#991b1b] text-[10px] font-semibold px-2.5 py-0.5 rounded-[3px] uppercase border border-[#fecaca]">
                        {inc.type.replace('_', ' ')}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-[3px] uppercase border ${
                          inc.severity === 'critical' || inc.severity === 'high'
                            ? 'bg-[#23272e] text-white border-[#23272e]'
                            : 'bg-[#fef7e6] text-[#7c5608] border-[#e0a82e]'
                        }`}
                      >
                        {inc.severity} severity
                      </span>
                      <span className="font-mono text-[#4b5360] text-[10px]">ID: {inc.id}</span>
                      {inc.booking_id && (
                        <span className="font-mono text-[#23272e] text-[10px]">Booking: {inc.booking_id}</span>
                      )}
                    </div>

                    <h2 className="font-serif text-lg font-semibold text-[#23272e]">
                      {inc.description}
                    </h2>

                    <div className="text-[#454c57] flex flex-wrap gap-4 text-[11px]">
                      <span>
                        <strong className="text-[#23272e]">Reporter:</strong> {reporter?.full_name || inc.reporter_id} ({reporter?.role})
                      </span>
                      <span>
                        <strong className="text-[#23272e]">Logged:</strong> {new Date(inc.created_at).toLocaleString()}
                      </span>
                    </div>

                    {inc.penalty_proposal && (
                      <div className="bg-[#fef7e6] p-3 rounded-[3px] border border-[#e0a82e] text-[#7c5608] text-[11px]">
                        <span className="font-semibold block">
                          {inc.penalty_confirmed ? 'Confirmed Penalty:' : 'Pending Penalty Proposal (Human Review Required):'}
                        </span>
                        {inc.penalty_proposal}
                      </div>
                    )}

                    {inc.resolution && (
                      <div className="bg-[#f0fdf4] p-3 rounded-[3px] border border-[#bbf7d0] text-[#15803d] text-[11px]">
                        <span className="font-semibold block">Resolution Verdict:</span>
                        {inc.resolution}
                      </div>
                    )}
                  </div>

                  {/* Actions Column */}
                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2 min-w-[190px]">
                    {inc.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => setSelectedIncident(inc)}
                        className="btn-press py-2 px-4 bg-[#15803d] hover:bg-[#166534] text-white rounded-[3px] text-xs font-semibold text-center"
                      >
                        Resolve &amp; Confirm →
                      </button>
                    )}

                    {inc.status !== 'resolved' && !inc.appeal_filed && (
                      <button
                        type="button"
                        onClick={() => handleFileAppeal(inc)}
                        className="btn-press py-2 px-4 bg-white hover:bg-[#f8f9fa] text-[#23272e] rounded-[3px] text-xs font-semibold border border-[#c5cbd5] text-center"
                      >
                        File Disciplinary Appeal
                      </button>
                    )}

                    {inc.appeal_filed && (
                      <span className="text-[10px] font-semibold text-[#7c5608] bg-[#fef7e6] border border-[#e0a82e] px-3 py-1.5 rounded-[3px] text-center">
                        Appeal Pending Admin Review
                      </span>
                    )}

                    {inc.booking_id && (
                      <button
                        type="button"
                        onClick={() => router.push(`/bookings/${inc.booking_id}`)}
                        className="btn-press py-2 px-4 text-[#23272e] hover:bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] text-xs font-semibold text-center"
                      >
                        View Booking Timeline
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Report New Incident Modal */}
        {showReportModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="File incident report"
            className="fixed inset-0 bg-[#23272e]/60 flex items-center justify-center p-4 z-50"
          >
            <div className="animate-fade-up bg-white border border-[#c5cbd5] border-t-4 border-t-[#e0a82e] rounded-[3px] p-6 max-w-lg w-full shadow-xl space-y-4 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-[#e5e8ee]">
                <h3 className="font-serif text-lg font-semibold text-[#23272e]">
                  File Incident Report.
                </h3>
                <button type="button" aria-label="Close incident report modal" onClick={() => setShowReportModal(false)} className="text-[#4b5360] hover:text-[#23272e]">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateIncident} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                    Related Reservation ID
                  </label>
                  <select
                    value={newBookingId}
                    onChange={(e) => setNewBookingId(e.target.value)}
                    className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 font-medium cursor-pointer"
                  >
                    <option value="">General Facility / Non-Booking</option>
                    {bookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id} — {b.purpose.slice(0, 30)}...
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                      Incident Type
                    </label>
                    <select
                      value={newType}
                      onChange={(e) => setNewType(e.target.value as IncidentType)}
                      className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 font-medium cursor-pointer"
                    >
                      <option value="damage">Physical Hardware Damage</option>
                      <option value="delay">Overdue Holding / Delay</option>
                      <option value="safety">Safety Protocol Breach</option>
                      <option value="no_show">No-Show / Unclaimed Slot</option>
                      <option value="misuse">Improper Material / Misuse</option>
                      <option value="scheduling_conflict">Scheduling Conflict</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                      Severity
                    </label>
                    <select
                      value={newSeverity}
                      onChange={(e) => setNewSeverity(e.target.value as IncidentSeverity)}
                      className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 font-medium cursor-pointer"
                    >
                      <option value="low">Low (Cosmetic / Minor Delay)</option>
                      <option value="medium">Medium (Requires Calibration)</option>
                      <option value="high">High (Part Replacement Needed)</option>
                      <option value="critical">Critical (Safety Hazard / Halt)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                    Factual Description &amp; Statement *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe observed state, exact damages, or timeline of delay..."
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 text-[#23272e]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#e5e8ee]">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="btn-press px-4 py-2 border border-[#c5cbd5] rounded-[3px] font-semibold text-[#23272e] hover:bg-[#f8f9fa]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingReport}
                    className="btn-press px-5 py-2 bg-[#991b1b] hover:bg-[#7f1d1d] text-white rounded-[3px] font-semibold"
                  >
                    {isSubmittingReport ? 'Filing...' : 'Submit Incident Report'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Resolution Modal */}
        {selectedIncident && (
          <div className="fixed inset-0 bg-[#23272e]/60 flex items-center justify-center p-4 z-50">
            <div className="animate-fade-up bg-white border border-[#c5cbd5] border-t-4 border-t-[#e0a82e] rounded-[3px] p-6 max-w-lg w-full shadow-xl space-y-4 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-[#e5e8ee]">
                <h3 className="font-serif text-lg font-semibold text-[#23272e]">
                  Resolve Incident &amp; Confirm Proposal.
                </h3>
                <button type="button" onClick={() => setSelectedIncident(null)} className="text-[#4b5360] hover:text-[#23272e]">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                  Resolution Action
                </label>
                <select
                  value={resolutionType}
                  onChange={(e) => setResolutionType(e.target.value as any)}
                  className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 font-semibold cursor-pointer"
                >
                  <option value="warning">Formal Safety Warning (No financial penalty)</option>
                  <option value="deduction">Deposit Deduction (₹25 Deductible)</option>
                  <option value="suspension">1-Week Privilege Suspension</option>
                  <option value="no_action">Dismiss / No Action (Equipment Calibrated)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                  Written Justification / Verdict *
                </label>
                <textarea
                  rows={2}
                  value={penaltyText}
                  onChange={(e) => setPenaltyText(e.target.value)}
                  className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 text-[#23272e]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#e5e8ee]">
                <button
                  type="button"
                  onClick={() => setSelectedIncident(null)}
                  className="btn-press px-4 py-2 border border-[#c5cbd5] rounded-[3px] font-semibold text-[#23272e] hover:bg-[#f8f9fa]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isResolving}
                  onClick={handleConfirmResolution}
                  className="btn-press px-5 py-2 bg-[#15803d] hover:bg-[#166534] text-white rounded-[3px] font-semibold"
                >
                  {isResolving ? 'Executing...' : 'Confirm Human Verdict'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
