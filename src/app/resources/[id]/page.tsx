// ============================================================
// Yantrz — Resource Detail, Eligibility & Booking
// ============================================================

"use client";

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { Check, X, Clock, MapPin, ShieldCheck, AlertTriangle, Loader2 } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';
import { checkEligibility } from '@/lib/eligibility';
import { PurposeType, Booking } from '@/lib/types';

export default function ResourceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const resourceId = params?.id as string;

  const {
    resources,
    currentUser,
    users,
    badges,
    bookings,
    requestBooking,
    isMounted,
  } = useAppContext();

  const resource = useMemo(() => {
    return resources.find((r) => r.id === resourceId) || resources[0];
  }, [resources, resourceId]);

  const owner = useMemo(() => {
    return users.find((u) => u.id === resource?.owner_id);
  }, [users, resource]);

  const requiredBadge = useMemo(() => {
    return badges.find((b) => b.id === resource?.required_badge_id);
  }, [badges, resource]);

  // Eligibility evaluation
  const eligibility = useMemo(() => {
    return checkEligibility(currentUser, resource);
  }, [currentUser, resource]);

  // Booking Form State
  const [bookingDate, setBookingDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 24 * 3600000);
    return tomorrow.toISOString().split('T')[0];
  });
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [purposeType, setPurposeType] = useState<PurposeType>('course_project');
  const [purpose, setPurpose] = useState('');
  const [agreedToRules, setAgreedToRules] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Compute duration
  const durationHours = useMemo(() => {
    if (!startTime || !endTime) return 2;
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const diff = endH + endM / 60 - (startH + startM / 60);
    return Math.max(0.5, Math.round(diff * 10) / 10);
  }, [startTime, endTime]);

  // Conflict Check with Existing Bookings
  const hasConflict = useMemo(() => {
    if (!bookingDate || !startTime || !endTime) return false;
    const reqStart = new Date(`${bookingDate}T${startTime}:00Z`).getTime();
    const reqEnd = new Date(`${bookingDate}T${endTime}:00Z`).getTime();

    return bookings.some(
      (b) =>
        b.resource_id === resource.id &&
        ['approved', 'checked_in'].includes(b.status) &&
        new Date(b.start_time).getTime() < reqEnd &&
        new Date(b.end_time).getTime() > reqStart
    );
  }, [bookings, resource.id, bookingDate, startTime, endTime]);

  const totalCost = (resource.hourly_rate * durationHours).toFixed(2);

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      router.push('/login');
      return;
    }
    if (!eligibility.isEligible) {
      setErrorMessage('You must satisfy all prerequisite requirements before requesting this equipment.');
      return;
    }
    if (!agreedToRules) {
      setErrorMessage('You must accept the facility usage rules checklist before proceeding.');
      return;
    }
    if (durationHours <= 0) {
      setErrorMessage('End time must be after start time.');
      return;
    }
    if (resource.max_booking_hours && durationHours > resource.max_booking_hours) {
      setErrorMessage(`Maximum booking length for this resource is ${resource.max_booking_hours} hours.`);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const startIso = `${bookingDate}T${startTime}:00Z`;
      const endIso = `${bookingDate}T${endTime}:00Z`;

      const newBooking: Booking = {
        id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        resource_id: resource.id,
        user_id: currentUser.id,
        start_time: startIso,
        end_time: endIso,
        due_at: endIso,
        purpose,
        purpose_type: purposeType,
        status: hasConflict ? 'waitlisted' : 'pending',
        explanation_code: hasConflict ? 'WAITLISTED_SLOT_CONFLICT' : 'PENDING_HUMAN_REVIEW',
        message: hasConflict
          ? 'Requested slot overlaps with an approved booking. You have been placed on the FIFO waitlist.'
          : 'Request routed for owner review.',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      await requestBooking(newBooking);
      setSubmittedSuccess(true);
      setTimeout(() => {
        router.push('/my-bookings');
      }, 2500);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to submit booking request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isMounted || !resource) {
    return (
      <div className="min-h-screen bg-[#f2f3f5] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-[#23272e] border-t-[#e0a82e] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f2f3f5] text-[#23272e] flex flex-col font-sans">
      <Navbar />

      {/* Breadcrumb Header */}
      <div className="bg-[#d8dce3] border-b border-[#c2c8d2] py-3.5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="editorial-link text-xs font-semibold text-[#23272e]"
          >
            ← Back to Equipment Catalog
          </button>
          <span className="text-xs text-[#454c57] font-mono">ID: {resource.id}</span>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {submittedSuccess && (
          <div className="animate-fade-up mb-6 p-4 bg-white border border-[#15803d] border-l-4 border-l-[#15803d] rounded-[3px] flex items-center gap-3 text-[#23272e] shadow-xs">
            <Check className="w-5 h-5 text-[#15803d] shrink-0" strokeWidth={2.25} />
            <div>
              <p className="font-semibold text-sm">
                Booking request submitted to {owner?.full_name || 'the equipment owner'}.
              </p>
              <p className="text-xs text-[#454c57] mt-0.5">
                Cryptographic audit log recorded. Redirecting to your bookings ledger...
              </p>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="animate-fade-up mb-6 p-4 bg-[#fef2f2] border border-[#fecaca] border-l-4 border-l-[#dc2626] rounded-[3px] flex items-center gap-3 text-[#991b1b] shadow-xs">
            <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={2} />
            <p className="font-semibold text-xs">{errorMessage}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Media, Specs, Owner Info & Rules (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header Card */}
            <div className="bg-white rounded-[3px] border border-[#cfd5df] overflow-hidden shadow-xs">
              <div className="h-72 w-full relative bg-[#23272e]">
                <Image
                  src={
                    resource.image_url ||
                    resource.image ||
                    resource.baselinePhotoUrl ||
                    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800'
                  }
                  alt={resource.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover"
                />
                <div className="absolute top-4 left-4 flex gap-2">
                  <span className="bg-[#23272e] text-white text-xs font-semibold px-3 py-1 rounded-[3px] uppercase tracking-wider">
                    {resource.category.replace('_', ' ')}
                  </span>
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-[3px] uppercase border ${
                      resource.status === 'available'
                        ? 'bg-white text-[#15803d] border-[#bbf7d0]'
                        : 'bg-white text-[#991b1b] border-[#fecaca]'
                    }`}
                  >
                    {resource.status}
                  </span>
                </div>
              </div>

              <div className="p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e5e8ee]">
                  <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#23272e]">
                      {resource.name}.
                    </h1>
                    <p className="text-xs text-[#4b5360] mt-1.5 flex items-center gap-1.5 font-medium">
                      <MapPin className="w-4 h-4 text-[#525a66]" strokeWidth={1.75} />
                      {resource.location}
                    </p>
                  </div>

                  <div className="text-right space-y-1.5">
                    <div>
                      <span className="text-2xl font-bold font-mono text-[#23272e]">
                        ₹{resource.hourly_rate}
                      </span>
                      <span className="text-xs text-[#4b5360]"> / hour</span>
                      {resource.deposit_amount > 0 && (
                        <span className="text-[11px] text-[#4b5360] block font-medium">
                          +₹{resource.deposit_amount} refundable security deposit
                        </span>
                      )}
                    </div>
                    {currentUser && ['owner', 'manager', 'admin'].includes(currentUser.role) && (
                      <button
                        type="button"
                        onClick={() => router.push(`/resources/${resource.id}/qr`)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#23272e] text-white text-[11px] font-semibold uppercase tracking-[0.06em] rounded-[3px] hover:bg-[#3a404a] transition"
                      >
                        Generate QR Placard
                      </button>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="mt-6">
                  <h3 className="text-[11px] font-semibold text-[#454c57] uppercase tracking-[0.1em] mb-2">
                    Equipment Overview
                  </h3>
                  <p className="text-sm text-[#3a404a] leading-relaxed">
                    {resource.description}
                  </p>
                </div>

                {/* Technical Specifications */}
                {resource.specs && Object.keys(resource.specs).length > 0 && (
                  <div className="mt-6 pt-6 border-t border-[#e5e8ee]">
                    <h3 className="text-[11px] font-semibold text-[#454c57] uppercase tracking-[0.1em] mb-3">
                      Hardware Specifications
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {Object.entries(resource.specs).map(([key, val]) => (
                        <div
                          key={key}
                          className="bg-[#f8f9fa] rounded-[3px] p-3 border border-[#e2e5ea] flex justify-between items-center text-xs"
                        >
                          <span className="font-medium text-[#4b5360]">{key}:</span>
                          <span className="font-semibold text-[#23272e] text-right">{val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Facility Usage Rules */}
                <div className="mt-6 pt-6 border-t border-[#e5e8ee]">
                  <h3 className="text-[11px] font-semibold text-[#454c57] uppercase tracking-[0.1em] mb-3">
                    Facility Safety Protocols &amp; Rules
                  </h3>
                  <div className="bg-[#f8f9fa] rounded-[3px] p-4 border border-[#cfd5df] text-xs text-[#23272e] whitespace-pre-line leading-relaxed font-mono">
                    {resource.rules}
                  </div>
                </div>

                {/* Verified Owner Card */}
                {owner && (
                  <div className="mt-6 pt-6 border-t border-[#e5e8ee] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Image
                        src={owner.avatar_url || 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150'}
                        alt={owner.full_name}
                        width={40}
                        height={40}
                        className="w-10 h-10 rounded-[3px] object-cover border border-[#c5cbd5]"
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-[#23272e]">{owner.full_name}</span>
                          <span className="inline-flex items-center gap-1 bg-[#fef7e6] text-[#7c5608] text-[10px] font-semibold px-2 py-0.5 rounded-[3px] border border-[#e0a82e]">
                            <ShieldCheck className="w-3 h-3" strokeWidth={2} />
                            Verified Owner
                          </span>
                        </div>
                        <p className="text-xs text-[#4b5360]">{owner.email}</p>
                      </div>
                    </div>
                    <span className="text-xs text-[#4b5360] font-medium">Trust Tier {owner.trust_tier}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Weekly Availability Schedule Preview */}
            <div className="bg-white rounded-[3px] border border-[#cfd5df] p-6 shadow-xs">
              <h3 className="text-sm font-semibold text-[#23272e] mb-2 flex items-center gap-2">
                <span>Weekly Operational Hours</span>
                <span className="text-xs text-[#4b5360] font-normal">
                  ({resource.operating_hours?.start || '08:00'} – {resource.operating_hours?.end || '20:00'})
                </span>
              </h3>
              <div className="grid grid-cols-7 gap-2 text-center text-xs mt-4">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                  const key = day.toLowerCase();
                  const avail = resource.weekly_availability?.[key];
                  const isOpen = avail ? avail.open : day !== 'Sun';
                  return (
                    <div
                      key={day}
                      className={`p-3 rounded-[3px] border ${
                        isOpen
                          ? 'bg-[#f0fdf4] border-[#bbf7d0] text-[#14532d]'
                          : 'bg-[#f8f9fa] border-[#e2e5ea] text-[#525a66]'
                      }`}
                    >
                      <p className="font-semibold">{day}</p>
                      <p className="text-[10px] mt-1 font-medium">{isOpen ? 'Open' : 'Closed'}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Pre-Flight Eligibility & Booking Form (1 col) */}
          <div className="space-y-6">
            {/* Interactive "Am I Eligible?" Checklist */}
            <div className="bg-white rounded-[3px] border border-[#cfd5df] border-t-4 border-t-[#e0a82e] p-6 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-[#e5e8ee]">
                <h3 className="text-sm font-semibold text-[#23272e]">
                  Am I Eligible to Book?
                </h3>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-[3px] uppercase border ${
                    eligibility.isEligible
                      ? 'bg-[#f0fdf4] text-[#15803d] border-[#bbf7d0]'
                      : eligibility.hasPending
                      ? 'bg-[#fef7e6] text-[#7c5608] border-[#e0a82e]'
                      : 'bg-[#fef7e6] text-[#7c5608] border-[#e0a82e]'
                  }`}
                >
                  {eligibility.isEligible ? 'Passed' : eligibility.hasPending ? 'Pending' : 'Action Required'}
                </span>
              </div>

              <div className="divide-y divide-[#e5e8ee] mt-2">
                {eligibility.checks.map((check, idx) => (
                  <div
                    key={check.id}
                    style={{ animationDelay: `${idx * 60}ms` }}
                    className="animate-fade-up py-3 text-xs"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 shrink-0">
                        {check.status === 'pass' ? (
                          <Check className="w-4 h-4 text-[#15803d]" strokeWidth={2.25} />
                        ) : check.status === 'pending' ? (
                          <Clock className="w-4 h-4 text-[#b45309]" strokeWidth={2} />
                        ) : (
                          <X className="w-4 h-4 text-[#b45309]" strokeWidth={2.25} />
                        )}
                      </span>
                      <div className="flex-1">
                        <p className="font-semibold text-[#23272e]">{check.label}</p>
                        <p className="text-[11px] text-[#454c57] mt-0.5 leading-relaxed">
                          {check.detail}
                        </p>
                        {check.fix_action && check.status !== 'pass' && (
                          <p className="text-[11px] text-[#7c5608] font-semibold mt-1">
                            Action: {check.fix_action}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {!eligibility.isEligible && (
                <div className="mt-4 pt-3 border-t border-[#e5e8ee]">
                  <button
                    type="button"
                    onClick={() => router.push('/profile')}
                    className="btn-press w-full py-2 bg-[#f2f3f5] hover:bg-[#e5e8ee] text-[#23272e] border border-[#c5cbd5] text-xs font-semibold rounded-[3px] text-center"
                  >
                    Upload Missing Safety Certificate →
                  </button>
                </div>
              )}
            </div>

            {/* Booking Request Form */}
            <div className="bg-white rounded-[3px] border border-[#cfd5df] p-6 shadow-xs">
              <h3 className="text-sm font-semibold text-[#23272e] pb-3 border-b border-[#e5e8ee]">
                Reserve Equipment
              </h3>

              <form onSubmit={handleSubmitBooking} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                    Reservation Date
                  </label>
                  <input
                    type="date"
                    required
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 text-[#23272e] font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 text-[#23272e] font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 text-[#23272e] font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                    Purpose Category
                  </label>
                  <select
                    value={purposeType}
                    onChange={(e) => setPurposeType(e.target.value as PurposeType)}
                    className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 text-[#23272e] font-medium cursor-pointer"
                  >
                    <option value="course_project">Course Project</option>
                    <option value="research">Academic Research</option>
                    <option value="startup_prototype">Startup Prototype</option>
                    <option value="casual_use">Casual / Personal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#3a404a] uppercase tracking-[0.08em] mb-1">
                    Project Description &amp; Materials
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe specific components, material thickness, and intended fabrication steps..."
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] p-2.5 text-[#23272e] font-medium"
                  />
                </div>

                {/* Weekly Quota & Queue Summary */}
                <div className="bg-[#f8f9fa] rounded-[3px] p-3.5 border border-[#cfd5df] space-y-1.5 text-[11px]">
                  <div className="text-[#3a404a] flex justify-between">
                    <span>Weekly Usage</span>
                    <span className="font-mono font-semibold text-[#23272e]">
                      {currentUser?.weekly_booked_hours || 0} / 30 hrs
                    </span>
                  </div>
                  <div className="text-[#3a404a] flex justify-between">
                    <span>Daily Resource Cap</span>
                    <span className="font-mono font-semibold text-[#23272e]">
                      {resource.max_per_day || 2} bookings / day
                    </span>
                  </div>
                  <div className="text-[#3a404a] flex justify-between">
                    <span>Waitlist Order</span>
                    <span className="font-semibold text-[#23272e]">First-Come, First-Served</span>
                  </div>
                </div>

                {hasConflict && (
                  <div className="p-3 bg-[#fef7e6] border border-[#e0a82e] rounded-[3px] text-[#7c5608] text-[11px]">
                    <span className="font-semibold block">Slot has competing booking</span>
                    Submitting will place you on the FIFO waitlist if the slot opens up.
                  </div>
                )}

                <label className="flex items-start gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={agreedToRules}
                    onChange={(e) => setAgreedToRules(e.target.checked)}
                    className="w-4 h-4 accent-[#e0a82e] rounded-[3px] border-[#c5cbd5] mt-0.5"
                  />
                  <span className="text-[11px] text-[#3a404a] font-medium">
                    I have read and agree to all facility safety checklists and cleanliness guidelines.
                  </span>
                </label>

                <div className="pt-2 border-t border-[#e5e8ee] flex justify-between items-center">
                  <span className="font-semibold text-[#454c57]">Estimated Total ({durationHours} hrs):</span>
                  <span className="text-base font-bold font-mono text-[#23272e]">₹{totalCost}</span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !eligibility.isEligible || !agreedToRules}
                  className={`btn-press w-full py-2.5 rounded-[3px] font-semibold text-xs uppercase tracking-[0.08em] flex items-center justify-center gap-2 ${
                    eligibility.isEligible && agreedToRules
                      ? 'bg-[#23272e] hover:bg-[#171a1f] text-white'
                      : 'bg-[#e2e5ea] text-[#6b7280] cursor-not-allowed'
                  }`}
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {isSubmitting
                      ? 'Submitting Request...'
                      : hasConflict
                      ? 'Join Explainable Waitlist'
                      : 'Submit Booking Request'}
                  </span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
