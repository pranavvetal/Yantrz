// ============================================================
// Yantrz — Cryptographic SHA-256 Audit Trail Explorer
// ============================================================

"use client";

import React, { useState, useMemo } from 'react';
import { ShieldCheck, AlertTriangle, Link2, ChevronDown, ChevronUp } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';
import { verifyAuditChain } from '@/lib/audit';
import { getDB, saveDB, initializeSeedWithHashes } from '@/lib/db';
import { can } from '@/lib/permissions';

export default function AuditPage() {
  const {
    currentUser,
    auditLogs,
    resources,
    refreshDB,
    isMounted,
  } = useAppContext();

  const [filterAction, setFilterAction] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // Verification Results State
  const [verificationResult, setVerificationResult] = useState<{
    valid: boolean;
    broken_at?: string;
    message: string;
  } | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [tamperNotice, setTamperNotice] = useState<string | null>(null);
  const [chainAnimState, setChainAnimState] = useState<'normal' | 'tampered' | 'repaired'>('normal');

  // Role-based filtering of audit logs
  const visibleLogs = useMemo(() => {
    if (!currentUser) return [];

    let filtered = auditLogs;

    if (currentUser.role === 'admin') {
      filtered = auditLogs;
    } else if (currentUser.role === 'owner' || currentUser.role === 'manager') {
      const myResIds = resources
        .filter((r) => r.owner_id === currentUser.id || r.manager_id === currentUser.id)
        .map((r) => r.id);

      filtered = auditLogs.filter(
        (l) =>
          l.performed_by === currentUser.id ||
          myResIds.includes(l.entity_id) ||
          myResIds.includes((l.payload as any)?.resource_id) ||
          l.entity === 'system'
      );
    } else {
      filtered = auditLogs.filter(
        (l) => l.performed_by === currentUser.id || (l.payload as any)?.student_id === currentUser.id
      );
    }

    return filtered.filter((l) => {
      const matchAction = !filterAction || l.action.toLowerCase().includes(filterAction.toLowerCase());
      const matchSearch =
        !searchTerm ||
        l.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.entity_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.action.toLowerCase().includes(searchTerm.toLowerCase());
      return matchAction && matchSearch;
    });
  }, [auditLogs, currentUser, resources, filterAction, searchTerm]);

  const handleVerifyChain = async () => {
    setIsVerifying(true);
    try {
      const res = await verifyAuditChain(auditLogs);
      setVerificationResult(res);
      if (!res.valid) {
        setChainAnimState('tampered');
      }
    } catch (err: unknown) {
      setVerificationResult({
        valid: false,
        message: `Verification algorithm error: ${err instanceof Error ? err.message : 'Unknown error'}`,
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleTamperWithLog = () => {
    if (auditLogs.length < 2) return;
    const db = getDB();
    const targetIdx = 1;
    const originalAction = db.audit_logs[targetIdx].action;

    db.audit_logs[targetIdx].reason =
      'TAMPERED: Unauthorized modification injected into payload for demo evaluation.';
    db.audit_logs[targetIdx].payload = {
      ...db.audit_logs[targetIdx].payload,
      forged_override: true,
    };
    saveDB(db);
    refreshDB();
    setChainAnimState('tampered');

    setTamperNotice(
      `Tampered with log block #${targetIdx} ("${originalAction}"). Click "Verify Chain Integrity" to detect and pinpoint the broken link.`
    );
  };

  const handleRepairChain = async () => {
    const validDb = await initializeSeedWithHashes();
    saveDB(validDb);
    refreshDB();
    setVerificationResult(null);
    setChainAnimState('repaired');
    setTamperNotice('Audit ledger repaired: All SHA-256 links cryptographically re-signed and valid.');
    setTimeout(() => setTamperNotice(null), 4000);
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

      {/* Header Band */}
      <header className="bg-[#d8dce3] border-b border-[#c2c8d2] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5">
            <div className="animate-fade-up flex items-center gap-2.5">
              <span className="w-6 h-[2px] bg-[#e0a82e] inline-block shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3a404a]">
                SHA-256 MERKLE HASH CHAIN
              </span>
            </div>
            <h1 className="animate-fade-up font-serif text-3xl font-semibold text-[#23272e]">
              Immutable Cryptographic Audit Ledger.
            </h1>
            <p className="animate-fade-up text-xs sm:text-sm text-[#3a404a] max-w-2xl leading-relaxed">
              Every resource listing, qualification check, booking decision, condition report, and
              penalty resolution is cryptographically chained with zero retroactive deletion.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleVerifyChain}
              disabled={isVerifying}
              className="btn-press px-4 py-2.5 bg-[#23272e] hover:bg-[#171a1f] text-white rounded-[3px] text-xs font-semibold flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-[#e0a82e]" strokeWidth={2} />
              <span>{isVerifying ? 'Verifying Hashes...' : 'Verify Chain Integrity'}</span>
            </button>

            {can(currentUser, 'tamper_audit') && (
              <>
                <button
                  type="button"
                  onClick={handleTamperWithLog}
                  className="btn-press px-3.5 py-2.5 bg-white hover:bg-[#fef2f2] text-[#991b1b] border border-[#fecaca] rounded-[3px] text-xs font-semibold flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Tamper with Block</span>
                </button>
                <button
                  type="button"
                  onClick={handleRepairChain}
                  className="btn-press px-3.5 py-2.5 bg-white hover:bg-[#f8f9fa] text-[#23272e] border border-[#c5cbd5] rounded-[3px] text-xs font-semibold"
                >
                  Repair Chain
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {/* Visual Block Chain Strip */}
        {visibleLogs.length > 0 && (
          <div className="bg-white border border-[#cfd5df] rounded-[3px] p-4 mb-6 overflow-x-auto">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#454c57] flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#9a6b0d]" strokeWidth={2} />
                Chain Linkage Preview ({Math.min(visibleLogs.length, 6)} recent blocks)
              </span>
              <span className="text-[11px] font-mono text-[#4b5360]">
                {chainAnimState === 'tampered'
                  ? 'BROKEN LINK DETECTED'
                  : chainAnimState === 'repaired'
                  ? 'CHAIN RE-SIGNED'
                  : 'HASH-CHAINED'}
              </span>
            </div>

            <div className="flex items-center min-w-max py-1">
              {visibleLogs.slice(0, 6).map((log, idx, arr) => {
                const isBrokenBlock =
                  chainAnimState === 'tampered' &&
                  (verificationResult?.broken_at === log.id || idx === 1);
                return (
                  <React.Fragment key={log.id}>
                    <div
                      className={`px-3 py-2 rounded-[3px] border text-[11px] font-mono shrink-0 ${
                        isBrokenBlock
                          ? 'bg-[#fef2f2] border-[#dc2626] text-[#991b1b]'
                          : 'bg-[#f8f9fa] border-[#c5cbd5] text-[#23272e]'
                      }`}
                    >
                      <span className="font-bold block">{log.action}</span>
                      <span className="text-[10px] text-[#4b5360]">{log.hash.slice(0, 10)}...</span>
                    </div>

                    {idx < arr.length - 1 && (
                      <div
                        className={`h-[2px] w-10 shrink-0 ${
                          isBrokenBlock
                            ? 'animate-tamper-flash'
                            : chainAnimState === 'repaired'
                            ? 'animate-repair-link'
                            : 'bg-[#e0a82e] animate-draw-x'
                        }`}
                        style={{ animationDelay: `${idx * 70}ms` }}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        {tamperNotice && (
          <div className="animate-fade-up mb-6 p-4 bg-[#fef7e6] border border-[#e0a82e] border-l-4 border-l-[#e0a82e] rounded-[3px] text-[#23272e] text-xs font-medium leading-relaxed">
            {tamperNotice}
          </div>
        )}

        {verificationResult && (
          <div
            className={`animate-fade-up mb-6 p-5 rounded-[3px] border border-l-4 text-xs leading-relaxed bg-white ${
              verificationResult.valid
                ? 'border-[#bbf7d0] border-l-[#15803d] text-[#23272e]'
                : 'border-[#fecaca] border-l-[#dc2626] text-[#991b1b]'
            }`}
          >
            <div className="flex items-start gap-3">
              {verificationResult.valid ? (
                <ShieldCheck className="w-5 h-5 text-[#15803d] shrink-0 mt-0.5" strokeWidth={2} />
              ) : (
                <AlertTriangle className="w-5 h-5 text-[#dc2626] shrink-0 mt-0.5" strokeWidth={2} />
              )}
              <div>
                <h3 className="font-semibold text-sm uppercase tracking-wider mb-1">
                  {verificationResult.valid
                    ? 'Cryptographic Verification Passed'
                    : 'Cryptographic Tamper Detected'}
                </h3>
                <p className="text-[#3a404a]">{verificationResult.message}</p>
                {verificationResult.broken_at && (
                  <p className="mt-1 font-mono text-[11px] text-[#991b1b]">
                    Failed Block ID: {verificationResult.broken_at}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white p-4 rounded-[3px] border border-[#cfd5df] mb-6 flex flex-col sm:flex-row gap-3 text-xs">
          <input
            type="text"
            placeholder="Search by action, reason, or entity ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] px-3 py-2 text-[#23272e] placeholder-[#525a66]"
          />

          <select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] px-3 py-2 text-[#23272e] cursor-pointer"
          >
            <option value="">All Event Actions</option>
            <option value="BOOKING">Booking Events</option>
            <option value="CHECK_IN">Check-in Events</option>
            <option value="RETURN">Return Events</option>
            <option value="RESOURCE">Resource Events</option>
            <option value="BADGE">Badge &amp; Certification</option>
            <option value="INCIDENT">Incident &amp; Penalty</option>
          </select>

          <span className="text-[#454c57] self-center text-[11px] font-mono">
            Showing {visibleLogs.length} events
          </span>
        </div>

        {/* Ledger Table */}
        <div className="bg-white rounded-[3px] border border-[#cfd5df] overflow-hidden shadow-xs">
          <div className="divide-y divide-[#e5e8ee] font-mono text-xs">
            {visibleLogs.length === 0 ? (
              <div className="p-10 text-center font-sans">
                <p className="text-sm text-[#3a404a]">No ledger events match your current filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setFilterAction('');
                  }}
                  className="btn-press mt-3 px-4 py-2 bg-[#23272e] text-white rounded-[3px] text-xs font-semibold"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              visibleLogs.map((log) => {
                const isExpanded = expandedLogId === log.id;

                return (
                  <div key={log.id} className="p-5 hover:bg-[#f8f9fa] transition-colors">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2 font-sans">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-[#4b5360] font-mono text-[11px]">
                          [{new Date(log.timestamp).toLocaleTimeString()}]
                        </span>
                        <span className="px-2 py-0.5 rounded-[3px] text-[10px] font-semibold bg-[#f2f3f5] text-[#23272e] border border-[#c5cbd5]">
                          {log.action}
                        </span>
                        <span className="text-[#3a404a] font-medium text-xs">
                          Entity: <strong className="text-[#23272e]">{log.entity}</strong> ({log.entity_id})
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#4b5360] font-mono">
                          Actor: {log.performed_by || 'system'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                          className="btn-press inline-flex items-center gap-1 text-[10px] font-semibold text-[#23272e] px-2.5 py-1 bg-[#f2f3f5] hover:bg-[#e5e8ee] rounded-[3px] border border-[#c5cbd5]"
                        >
                          <span>{isExpanded ? 'Hide Payload' : 'View Payload'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    <p className="text-[#23272e] text-xs font-sans pl-3 border-l-2 border-[#e0a82e] mt-2">
                      {log.reason}
                    </p>

                    <div className="mt-3 text-[10px] text-[#454c57] space-y-0.5 font-mono break-all bg-[#f8f9fa] p-2.5 rounded-[3px] border border-[#e2e5ea]">
                      <div>
                        <span className="text-[#4b5360]">SHA-256 Hash: </span>
                        <span className="text-[#15803d] font-semibold">{log.hash}</span>
                      </div>
                      <div>
                        <span className="text-[#4b5360]">Prev Block Hash: </span>
                        <span>{log.prev_hash}</span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 bg-[#f2f3f5] p-4 rounded-[3px] border border-[#c5cbd5] text-[11px] text-[#23272e] overflow-x-auto">
                        <pre className="font-mono">{JSON.stringify(log.payload, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
