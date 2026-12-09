// ============================================================
// Yantrz — QR Check-in & Baseline Condition Inspection
// ============================================================

"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Camera, ShieldCheck, Check, AlertTriangle, Upload, Loader2 } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';
import { verifyResourceToken } from '@/lib/qr';
import { readFileAsDataUrl } from '@/lib/upload-client';
import { Booking, getErrorMessage } from '@/lib/types';

export default function CheckInPage() {
  const router = useRouter();
  const {
    currentUser,
    bookings,
    resources,
    users,
    checkIn,
    isMounted,
  } = useAppContext();

  // Multi-step flow: 1. scan -> 2. condition_report -> 3. supervisor_pin -> 4. activated
  const [step, setStep] = useState<'scan' | 'checklist' | 'supervisor' | 'success'>('scan');

  // Input code / Scanned result & Camera Scanner
  const [manualCode, setManualCode] = useState('');
  const [scannedResourceId, setScannedResourceId] = useState<string | null>(null);
  const [matchedBooking, setMatchedBooking] = useState<Booking | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const qrScannerRef = useRef<{ isScanning?: boolean; stop: () => Promise<void>; clear: () => void } | null>(null);

  // Condition report state
  const [checklistState, setChecklistState] = useState<{ label: string; ok: boolean }[]>([]);
  const [notes, setNotes] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState('');
  const [supervisorPin, setSupervisorPin] = useState('');
  const [supervisorError, setSupervisorError] = useState<string | null>(null);
  const [isActivating, setIsActivating] = useState(false);

  // Eligible bookings for the current user (approved for check-in, or active checked_in for check-out)
  const myApprovedBookings = useMemo(() => {
    return bookings.filter(
      (b) => b.user_id === currentUser?.id && b.status === 'approved'
    );
  }, [bookings, currentUser]);

  const myActiveCheckedInBookings = useMemo(() => {
    return bookings.filter(
      (b) => b.user_id === currentUser?.id && b.status === 'checked_in'
    );
  }, [bookings, currentUser]);

  const matchedResource = useMemo(() => {
    return resources.find((r) => r.id === (scannedResourceId || matchedBooking?.resource_id));
  }, [resources, scannedResourceId, matchedBooking]);

  const assignedSupervisor = useMemo(() => {
    if (!matchedResource) return null;
    return (
      users.find((u) => u.id === matchedResource.manager_id) ||
      users.find((u) => u.id === matchedResource.owner_id) ||
      null
    );
  }, [users, matchedResource]);

  const stopCameraScanner = async () => {
    const scanner = qrScannerRef.current;
    if (scanner) {
      try {
        if (scanner.isScanning) {
          await scanner.stop();
        }
        scanner.clear();
      } catch {
        // Ignore cleanup errors when camera is already stopped
      }
      qrScannerRef.current = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCameraScanner();
    };
  }, []);

  const handleProcessCode = (code: string) => {
    setScanError(null);
    const result = verifyResourceToken(code);
    if (!result.valid || !result.resourceId) {
      setScanError('Unrecognized QR token format. Scan a valid equipment placard or enter resource ID.');
      return;
    }

    const resId = result.resourceId;
    setScannedResourceId(resId);

    // Find user's approved booking for this resource
    const booking = myApprovedBookings.find((b) => b.resource_id === resId);

    if (!booking) {
      const targetRes = resources.find((r) => r.id === resId);
      const ownerName = users.find((u) => u.id === targetRes?.owner_id)?.full_name || 'the equipment owner';
      setScanError(
        `No approved reservation found for "${targetRes?.name || resId}" under your account. Ensure your request has been approved by ${ownerName}.`
      );
      return;
    }

    setMatchedBooking(booking);
    setSupervisorPin('');
    setSupervisorError(null);

    // Initialize checklist items from resource
    const res = resources.find((r) => r.id === resId);
    const initialChecklist = (res?.usage_checklist || [
      'Visual exterior inspection clear of debris and damage',
      'Power connections grounded and switches intact',
      'Safety emergency stop button accessible and clear',
      'Personal Protective Equipment (glasses/lab coat) donned',
    ]).map((label) => ({ label, ok: true }));

    setChecklistState(initialChecklist);
    setStep('checklist');
  };

  const startCameraScanner = async () => {
    setCameraError(null);
    setScanError(null);
    await stopCameraScanner();

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = new Html5Qrcode('qr-reader');
      qrScannerRef.current = scanner;
      setIsCameraActive(true);

      const onDecoded = async (decodedText: string) => {
        await stopCameraScanner();
        handleProcessCode(decodedText);
      };

      try {
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          onDecoded,
          () => {}
        );
      } catch {
        const cameras = await Html5Qrcode.getCameras();
        if (!cameras || cameras.length === 0) {
          throw new Error('No camera device found on this system.');
        }
        await scanner.start(
          cameras[0].id,
          { fps: 10, qrbox: { width: 220, height: 220 } },
          onDecoded,
          () => {}
        );
      }
    } catch (err: unknown) {
      await stopCameraScanner();
      setCameraError(
        getErrorMessage(err, 'Unable to access camera. Allow camera permission or upload a QR image below.')
      );
    }
  };

  const handleScanQrImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError(null);
    setScanError(null);

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const fileScanner = new Html5Qrcode('qr-file-reader');
      const decodedText = await fileScanner.scanFile(file, false);
      fileScanner.clear();
      handleProcessCode(decodedText);
    } catch {
      setCameraError('Could not decode a valid QR code from that image file.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const result = await readFileAsDataUrl(file);
    if (!result.ok || !result.dataUrl) {
      toast.error(result.error || 'Unable to read photo.');
      return;
    }

    setPhotoName(file.name);
    setPhotoDataUrl(result.dataUrl);
  };

  const handleToggleCheckItem = (index: number) => {
    const updated = [...checklistState];
    updated[index].ok = !updated[index].ok;
    setChecklistState(updated);
  };

  const handleProceedFromChecklist = () => {
    if (!photoDataUrl) {
      toast.error('Mandatory safety requirement: Capture or upload pre-use baseline photo before activation.');
      return;
    }

    if (matchedResource?.requires_supervisor) {
      setStep('supervisor');
    } else {
      handleCompleteActivation();
    }
  };

  const handleCompleteActivation = async () => {
    if (!matchedBooking) return;
    setSupervisorError(null);

    if (matchedResource?.requires_supervisor) {
      if (!supervisorPin.trim()) {
        setSupervisorError(
          `Supervisor PIN is required. Please have ${assignedSupervisor?.full_name || 'the lab supervisor'} enter the resource PIN.`
        );
        return;
      }
    }

    setIsActivating(true);
    try {
      await checkIn(
        matchedBooking.id,
        checklistState,
        notes || 'Check-in baseline verified clean and operational.',
        photoDataUrl || undefined,
        supervisorPin.trim() || undefined
      );
      setStep('success');
    } catch (err: unknown) {
      setSupervisorError(getErrorMessage(err, 'Activation error'));
    } finally {
      setIsActivating(false);
    }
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

      <header className="bg-[#d8dce3] border-b border-[#c2c8d2] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-2">
          <div className="animate-fade-up flex items-center gap-2.5">
            <span className="w-6 h-[2px] bg-[#e0a82e] inline-block shrink-0" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3a404a]">
              HARDWARE ACTIVATION
            </span>
          </div>
          <h1 className="animate-fade-up font-serif text-3xl font-semibold text-[#23272e]">
            Equipment QR Check-in.
          </h1>
          <p className="animate-fade-up text-xs sm:text-sm text-[#3a404a]">
            Scan the equipment placard, capture a pre-use condition photo, and verify Supervisor PIN if required.
          </p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {myActiveCheckedInBookings.length > 0 && step === 'scan' && (
          <div className="mb-6 p-4 bg-white border border-[#cfd5df] border-l-4 border-l-[#e0a82e] rounded-[3px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="text-xs">
              <p className="font-semibold text-[#23272e]">
                You have {myActiveCheckedInBookings.length} active equipment session{myActiveCheckedInBookings.length > 1 ? 's' : ''} in progress.
              </p>
              <p className="text-[#4b5360] mt-0.5">
                Ready to check out? Complete your side-by-side return inspection to release the asset.
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/return')}
              className="px-4 py-2 bg-[#23272e] text-white text-xs font-semibold uppercase tracking-[0.06em] rounded-[3px] hover:bg-[#3a404a] shrink-0"
            >
              Check-out / Return →
            </button>
          </div>
        )}

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-8 text-xs font-semibold">
          <span className={`px-3 py-1 rounded-[3px] border ${step === 'scan' ? 'bg-[#23272e] text-white border-[#23272e]' : 'bg-white text-[#4b5360] border-[#cfd5df]'}`}>
            1. Scan QR
          </span>
          <span className="text-[#8f98a6]">→</span>
          <span className={`px-3 py-1 rounded-[3px] border ${step === 'checklist' ? 'bg-[#23272e] text-white border-[#23272e]' : 'bg-white text-[#4b5360] border-[#cfd5df]'}`}>
            2. Safety Baseline
          </span>
          {matchedResource?.requires_supervisor && (
            <>
              <span className="text-[#8f98a6]">→</span>
              <span className={`px-3 py-1 rounded-[3px] border ${step === 'supervisor' ? 'bg-[#23272e] text-white border-[#23272e]' : 'bg-white text-[#4b5360] border-[#cfd5df]'}`}>
                3. Supervisor PIN
              </span>
            </>
          )}
          <span className="text-[#8f98a6]">→</span>
          <span className={`px-3 py-1 rounded-[3px] border ${step === 'success' ? 'bg-[#15803d] text-white border-[#15803d]' : 'bg-white text-[#4b5360] border-[#cfd5df]'}`}>
            Ready
          </span>
        </div>

        {/* STEP 1: Scan & Verify */}
        {step === 'scan' && (
          <div className="bg-white rounded-[3px] border border-[#cfd5df] border-t-4 border-t-[#e0a82e] p-6 sm:p-8 shadow-xs text-center space-y-6">
            <div>
              <div className="w-11 h-11 rounded-[3px] bg-[#23272e] text-[#e0a82e] flex items-center justify-center mx-auto mb-3">
                <Camera className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <h2 className="font-serif text-2xl font-semibold text-[#23272e]">
                Scan Hardware Placard.
              </h2>
              <p className="text-xs text-[#4b5360] mt-1 max-w-sm mx-auto">
                Use your camera or upload a QR placard image to begin your pre-use safety inspection.
              </p>
            </div>

            {scanError && (
              <div className="p-4 bg-[#fef2f2] border border-[#fecaca] border-l-4 border-l-[#dc2626] rounded-[3px] text-[#991b1b] text-xs font-medium text-left flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2} />
                <span>{scanError}</span>
              </div>
            )}

            {cameraError && (
              <div className="p-4 bg-[#fef7e6] border border-[#e0a82e] rounded-[3px] text-[#7c5608] text-xs font-medium text-left flex items-start gap-2">
                <Camera className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2} />
                <span>{cameraError}</span>
              </div>
            )}

            {/* Live Camera QR Scanner */}
            <div className="bg-[#f8f9fa] p-5 rounded-[3px] border border-[#cfd5df] space-y-4">
              <div
                id="qr-reader"
                className={isCameraActive ? 'w-full max-w-sm mx-auto rounded-[3px] overflow-hidden border border-[#23272e] bg-black' : 'hidden'}
              />
              <div id="qr-file-reader" className="hidden" />

              <div className="flex flex-wrap items-center justify-center gap-3">
                {!isCameraActive ? (
                  <button
                    type="button"
                    onClick={startCameraScanner}
                    className="btn-press px-5 py-2.5 bg-[#23272e] hover:bg-[#171a1f] text-white rounded-[3px] text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4 text-[#e0a82e]" strokeWidth={1.75} />
                    <span>Start Camera QR Scanner</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCameraScanner}
                    className="btn-press px-5 py-2.5 bg-[#991b1b] hover:bg-[#7f1d1d] text-white rounded-[3px] text-xs font-semibold"
                  >
                    Stop Camera
                  </button>
                )}

                <label className="btn-press px-4 py-2.5 bg-white hover:bg-[#f2f3f5] text-[#23272e] border border-[#c5cbd5] rounded-[3px] text-xs font-semibold cursor-pointer inline-flex items-center gap-2">
                  <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Upload QR Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleScanQrImage}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Approved Reservations Ready for Check-in */}
            {myApprovedBookings.length > 0 && (
              <div className="text-left bg-[#f8f9fa] p-4 rounded-[3px] border border-[#cfd5df] space-y-2">
                <span className="text-[10px] font-semibold text-[#4b5360] uppercase tracking-wider block">
                  Your Confirmed Bookings Ready for QR Check-in:
                </span>
                <div className="space-y-2">
                  {myApprovedBookings.map((b) => {
                    const r = resources.find((res) => res.id === b.resource_id);
                    return (
                      <div
                        key={b.id}
                        className="bg-white p-3 rounded-[3px] border border-[#e2e5ea] flex items-center justify-between text-xs gap-3"
                      >
                        <div>
                          <span className="font-semibold text-[#23272e] block">{r?.name}</span>
                          <span className="text-[11px] text-[#4b5360]">
                            {new Date(b.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                            {new Date(b.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-[#23272e] bg-[#f2f3f5] border border-[#cfd5df] px-2.5 py-1 rounded-[3px]">
                          ID: {b.resource_id}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Manual Code Input Fallback */}
            <div className="pt-4 border-t border-[#e5e8ee] text-left">
              <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-2">
                Manual Code / Token Entry
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. res-laser-150w or LABLOOP:eyJyaWQ..."
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  className="flex-1 bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 text-xs text-[#23272e] font-mono"
                />
                <button
                  type="button"
                  onClick={() => handleProcessCode(manualCode)}
                  className="btn-press px-5 py-2.5 bg-[#23272e] hover:bg-[#171a1f] text-white rounded-[3px] text-xs font-semibold"
                >
                  Verify Code
                </button>
              </div>
            </div>

            <div className="flex justify-between items-center text-xs text-[#4b5360] pt-2">
              <button
                type="button"
                onClick={() => router.push('/return')}
                className="editorial-link text-[#23272e] font-semibold"
              >
                Returning equipment instead? Open Return Inspection →
              </button>
              <span>Grace window: ±30 min</span>
            </div>
          </div>
        )}

        {/* STEP 2: Pre-Use Safety Checklist & Condition Photo */}
        {step === 'checklist' && matchedResource && (
          <div className="bg-white rounded-[3px] border border-[#cfd5df] border-t-4 border-t-[#e0a82e] p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#e5e8ee]">
              <div>
                <span className="text-[10px] font-semibold text-[#7c5608] uppercase tracking-[0.1em] block">
                  Step 2 • Safety Verification
                </span>
                <h2 className="font-serif text-xl font-semibold text-[#23272e]">
                  {matchedResource.name}.
                </h2>
                <p className="text-xs text-[#4b5360]">{matchedResource.location}</p>
              </div>
              <button
                type="button"
                onClick={() => setStep('scan')}
                className="text-xs font-semibold text-[#4b5360] hover:text-[#23272e]"
              >
                Cancel
              </button>
            </div>

            {/* Baseline Photo Reference */}
            <div className="bg-[#f8f9fa] p-4 rounded-[3px] border border-[#cfd5df] flex flex-col sm:flex-row items-center gap-4 text-xs">
              <Image
                src={
                  matchedResource.image_url ||
                  matchedResource.image ||
                  'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=300'
                }
                alt="Baseline equipment"
                width={96}
                height={96}
                className="w-24 h-24 rounded-[3px] object-cover border border-[#c5cbd5]"
              />
              <div>
                <span className="font-semibold text-[#23272e] block">Baseline Reference Condition</span>
                <p className="text-[#454c57] text-[11px] mt-1 leading-relaxed">
                  Compare the physical state to this reference photo. Ensure work area is clear and no residual debris remains.
                </p>
              </div>
            </div>

            {/* Interactive Checklist */}
            <div className="space-y-2.5">
              <span className="text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] block">
                Mandatory Operational Checklist:
              </span>
              {checklistState.map((item, idx) => (
                <label
                  key={idx}
                  className={`flex items-start gap-3 p-3.5 rounded-[3px] border cursor-pointer text-xs transition-colors ${
                    item.ok
                      ? 'bg-[#f0fdf4] border-[#bbf7d0] text-[#23272e]'
                      : 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={item.ok}
                    onChange={() => handleToggleCheckItem(idx)}
                    className="w-4 h-4 accent-[#15803d] rounded-[3px] border-[#c5cbd5] mt-0.5"
                  />
                  <div className="flex-1">
                    <span className="font-semibold block">{item.label}</span>
                    {!item.ok && (
                      <span className="text-[10px] text-[#991b1b] font-semibold block mt-0.5">
                        Flagged abnormality — noted in condition report
                      </span>
                    )}
                  </div>
                </label>
              ))}
            </div>

            {/* Pre-Inspection Photo Proof */}
            <div className="space-y-2 text-xs">
              <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em]">
                Pre-Use Photo Proof * (Mandatory)
              </label>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoUpload}
                className="block w-full text-[#454c57] file:mr-4 file:py-2 file:px-4 file:rounded-[3px] file:border file:border-[#c5cbd5] file:text-xs file:font-semibold file:bg-white file:text-[#23272e] hover:file:bg-[#f2f3f5] cursor-pointer border border-[#c5cbd5] rounded-[3px] p-2 bg-[#f8f9fa]"
              />
              {photoDataUrl ? (
                <div className="mt-2 flex items-center gap-2.5 bg-[#f0fdf4] p-2.5 rounded-[3px] border border-[#bbf7d0] text-[#15803d]">
                  <Check className="w-4 h-4 shrink-0" strokeWidth={2.25} />
                  <span className="font-semibold truncate">Photo recorded: {photoName || 'Captured Asset'}</span>
                </div>
              ) : (
                <p className="text-[11px] text-[#4b5360]">
                  Capture or upload a photo of the machine work area and control panel before starting.
                </p>
              )}
            </div>

            {/* Notes */}
            <div className="text-xs">
              <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                Condition Notes or Existing Wear
              </label>
              <textarea
                rows={2}
                placeholder="Note any existing scratches, minor cosmetic blemishes, or anomalous sounds..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 text-[#23272e]"
              />
            </div>

            <button
              type="button"
              onClick={handleProceedFromChecklist}
              disabled={!photoDataUrl}
              className={`btn-press w-full py-3 rounded-[3px] font-semibold text-xs uppercase tracking-[0.08em] ${
                photoDataUrl
                  ? 'bg-[#23272e] hover:bg-[#171a1f] text-white'
                  : 'bg-[#e2e5ea] text-[#6b7280] cursor-not-allowed'
              }`}
            >
              {matchedResource.requires_supervisor
                ? 'Proceed to Supervisor PIN Verification →'
                : 'Confirm & Activate Hardware Access'}
            </button>
          </div>
        )}

        {/* STEP 3: Supervisor Sign-off (if required) */}
        {step === 'supervisor' && (
          <div className="bg-white rounded-[3px] border border-[#cfd5df] border-t-4 border-t-[#e0a82e] p-8 shadow-xs text-center space-y-6 max-w-md mx-auto">
            <div className="w-11 h-11 rounded-[3px] bg-[#23272e] text-[#e0a82e] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#23272e]">
                Staff Supervision Required.
              </h2>
              <p className="text-xs text-[#454c57] mt-1">
                This asset requires on-site supervisor endorsement before activation.{' '}
                <strong>{assignedSupervisor?.full_name || 'Your lab supervisor'}</strong> must enter the resource PIN.
              </p>
            </div>

            {supervisorError && (
              <div className="p-3 bg-[#fef2f2] border border-[#fecaca] rounded-[3px] text-[#991b1b] text-xs font-medium flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>{supervisorError}</span>
              </div>
            )}

            <div>
              <input
                type="password"
                maxLength={6}
                placeholder="••••"
                value={supervisorPin}
                onChange={(e) => {
                  setSupervisorPin(e.target.value);
                  setSupervisorError(null);
                }}
                className="w-40 text-center text-2xl tracking-widest font-mono font-bold bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-3 text-[#23272e]"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('checklist')}
                className="btn-press flex-1 py-2.5 border border-[#c5cbd5] rounded-[3px] text-xs font-semibold text-[#23272e] hover:bg-[#f8f9fa]"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleCompleteActivation}
                disabled={isActivating || supervisorPin.length < 4}
                className="btn-press flex-1 py-2.5 bg-[#15803d] hover:bg-[#166534] disabled:opacity-50 text-white rounded-[3px] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                {isActivating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isActivating ? 'Verifying...' : 'Unlock Power'}</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Success & Session Active */}
        {step === 'success' && matchedBooking && (
          <div className="bg-white rounded-[3px] border border-[#cfd5df] border-t-4 border-t-[#15803d] p-8 shadow-xs text-center space-y-6">
            <div className="w-12 h-12 rounded-[3px] bg-[#f0fdf4] border border-[#bbf7d0] text-[#15803d] flex items-center justify-center mx-auto">
              <Check className="w-6 h-6" strokeWidth={2.25} />
            </div>
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#23272e]">
                Equipment Session Activated.
              </h2>
              <p className="text-xs text-[#454c57] mt-1 max-w-sm mx-auto leading-relaxed">
                Check-in logged to cryptographic SHA-256 audit ledger. Baseline photos and checklists signed.
              </p>
            </div>

            <div className="bg-[#f8f9fa] p-4 rounded-[3px] border border-[#e2e5ea] text-xs text-left space-y-2">
              <div className="flex justify-between">
                <span className="text-[#4b5360]">Asset</span>
                <span className="font-semibold text-[#23272e]">{matchedResource?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4b5360]">Scheduled Return</span>
                <span className="font-mono font-semibold text-[#23272e]">
                  {new Date(matchedBooking.end_time).toLocaleTimeString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4b5360]">Audit Proof</span>
                <span className="font-mono text-[11px] text-[#15803d] font-semibold">CHECK_IN_RECORDED</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => router.push('/return')}
                className="btn-press flex-1 py-2.5 bg-[#23272e] hover:bg-[#171a1f] text-white rounded-[3px] font-semibold text-xs"
              >
                Go to Return Flow →
              </button>
              <button
                type="button"
                onClick={() => router.push('/my-bookings')}
                className="btn-press flex-1 py-2.5 bg-white hover:bg-[#f8f9fa] text-[#23272e] border border-[#c5cbd5] rounded-[3px] font-semibold text-xs"
              >
                View in My Bookings
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
