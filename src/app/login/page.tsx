// ============================================================
// Yantrz — Secure Login & Account Creation (Obsidian & Amber)
// ============================================================

"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Eye,
  EyeOff,
  ShieldCheck,
  Scale,
  Link2,
  Loader2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { useAppContext } from '@/lib/context';
import { User, UserRole } from '@/lib/types';
import { postDB } from '@/lib/db';
import { DEMO_ACCOUNTS, seedUserBadges } from '@/lib/seed';
import { useCountUp, useInViewOnce } from '@/lib/useMotion';
import toast from 'react-hot-toast';

const DEMO_DESCRIPTIONS: Record<UserRole, string> = {
  student: 'Browse eligible tools, check weekly quota, and request bookings.',
  faculty: 'Reserve analytical instruments and Tier 2 research bays.',
  researcher: 'Test multi-badge access, Trust Tiers, and QR check-in.',
  owner: 'Review booking queues, manage fleet status, and rotate Supervisor PINs.',
  manager: 'Verify uploaded certificates, inspect usage fairness, and resolve incidents.',
  admin: 'Inspect campus-wide live analytics, audit ledger, and all system roles.',
};

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  faculty: 'Faculty',
  researcher: 'Researcher',
  owner: 'Owner',
  manager: 'Manager',
  admin: 'Admin',
};

const TIMELINE_STEPS = [
  { num: '01', title: 'Discover', desc: 'Filter labs and tools by department, rate, and status.' },
  { num: '02', title: 'Qualify', desc: 'Verify required safety badges and Trust Tier automatically.' },
  { num: '03', title: 'Get approved', desc: 'FIFO queue routes requests for owner sign-off.' },
  { num: '04', title: 'Check in & return', desc: 'Scan QR placard, verify PIN, and inspect on return.' },
];

const ACCESS_GATES_PREVIEW = [
  { label: 'Verified Safety Badge', status: 'Verified' },
  { label: 'Trust Tier Clearance', status: 'Tier 1 -> 3' },
  { label: 'QR Camera Check-in', status: 'html5-qrcode' },
  { label: 'Supervisor PIN Lock', status: '4-6 Digit PIN' },
];

export default function LoginPage() {
  const router = useRouter();
  const { login, users, userBadges, refreshDB } = useAppContext();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [mounted, setMounted] = useState(false);

  // Login Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isNewAccountPrompt, setIsNewAccountPrompt] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Register Form State
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('student');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { ref: statsRef, inView: statsInView } = useInViewOnce<HTMLDivElement>(0.2);
  const { ref: scoreRef, inView: scoreInView } = useInViewOnce<HTMLDivElement>(0.2);

  const rolesCount = useCountUp(6, statsInView || mounted);
  const checksCount = useCountUp(6, statsInView || mounted);
  const tiersCount = useCountUp(4, statsInView || mounted);
  const shaCount = useCountUp(256, statsInView || mounted);
  const gatesTotalCount = useCountUp(6, scoreInView || mounted);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsNewAccountPrompt(false);

    const emailTrimmed = loginEmail.trim().toLowerCase();
    if (!emailTrimmed) {
      setErrorMessage('Please enter your university email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      let found = users.find((u) => u.email.toLowerCase() === emailTrimmed);

      if (!found) {
        const demoMatch = DEMO_ACCOUNTS.find(
          (d) => d.email.toLowerCase() === emailTrimmed
        );
        if (demoMatch) {
          const missingBadges = seedUserBadges.filter(
            (ub) => ub.user_id === demoMatch.id && !userBadges.some((cur) => cur.id === ub.id)
          );
          await postDB({
            users: [...users, demoMatch],
            ...(missingBadges.length > 0 ? { user_badges: [...userBadges, ...missingBadges] } : {}),
          });
          refreshDB();
          found = demoMatch;
        }
      }

      if (!found) {
        setErrorMessage('No account found with this email address.');
        setIsNewAccountPrompt(true);
        toast.error('No account found with this email address.');
        return;
      }

      const passwords = JSON.parse(localStorage.getItem('labloop_passwords') || '{}');
      const storedPass = passwords[found.id];

      if (storedPass && storedPass !== loginPassword) {
        setErrorMessage('Incorrect password. Please try again.');
        setIsNewAccountPrompt(false);
        toast.error('Incorrect password.');
        return;
      }

      login(found.id, found);
      toast.success(`Welcome back, ${found.full_name}.`);
      router.push('/');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    const emailTrimmed = regEmail.trim().toLowerCase();

    if (!regFullName.trim() || !emailTrimmed || !regPassword) {
      setRegError('Please fill in all required fields.');
      return;
    }

    if (regPassword.length < 4) {
      setRegError('Password must be at least 4 characters long.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError('Passwords do not match.');
      return;
    }

    const existing = users.find((u) => u.email.toLowerCase() === emailTrimmed);
    if (existing) {
      setRegError(`An account with email "${regEmail}" already exists. Please sign in.`);
      return;
    }

    setIsSubmitting(true);
    const newUserId = `usr-${Date.now()}`;
    const newUser: User = {
      id: newUserId,
      email: emailTrimmed,
      full_name: regFullName.trim(),
      name: regFullName.trim(),
      role: regRole,
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      trust_tier: regRole === 'researcher' || regRole === 'faculty' || regRole === 'owner' ? 2 : 1,
      no_show_count: 0,
      weekly_booked_hours: 0,
      on_time_returns: 5,
      clean_condition_reports: 5,
      open_incidents: 0,
      good_standing: true,
      created_at: new Date().toISOString(),
    };

    try {
      await postDB({ users: [newUser, ...users] });

      const passwords = JSON.parse(localStorage.getItem('labloop_passwords') || '{}');
      passwords[newUserId] = regPassword;
      localStorage.setItem('labloop_passwords', JSON.stringify(passwords));

      login(newUserId, newUser);
      refreshDB();
      toast.success(`Account created for ${regFullName.trim()}.`);
      router.push('/');
    } catch {
      setRegError('Failed to create account. Please try again.');
      toast.error('Failed to create account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectDemoCard = (demoAccount: User) => {
    setMode('login');
    setErrorMessage(null);
    setIsNewAccountPrompt(false);
    setLoginEmail(demoAccount.email);
    setLoginPassword('demo-access');
    toast.success(`Filled ${ROLE_LABELS[demoAccount.role]} demo credentials.`);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#090d14] text-[#f3f4f6]">
      <div className="flex-1 flex flex-col-reverse md:flex-row">
      {/* LEFT PANEL: Deep Obsidian & Circuit Branding (55% desktop) */}
      <section className="w-full md:w-[55%] bg-[#06090f] border-t md:border-t-0 md:border-r border-[#1f2633] p-6 sm:p-10 lg:px-14 lg:py-12 flex flex-col justify-between">
        <div className="max-w-xl mx-auto md:mx-0 w-full space-y-8">
          {/* Logo + Wordmark */}
          <div className="animate-fade-up flex items-center gap-3" style={{ animationDelay: '0ms' }}>
            <img
              src="/logo.png"
              alt="Yantrz logo"
              className="w-11 h-11 rounded-[3px] object-contain bg-[#06090f] border border-[#242c3b] p-1 shrink-0"
            />
            <div>
              <span className="font-serif text-2xl font-bold tracking-tight text-white block leading-none">
                Yantrz
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#e0a82e]">
                Lab Access Control
              </span>
            </div>
          </div>

          {/* Eyebrow, Headline & Subtext */}
          <div className="space-y-4">
            <div
              className="animate-fade-up flex items-center gap-2.5"
              style={{ animationDelay: '80ms' }}
            >
              <span className="w-6 h-[2px] bg-[#e0a82e] inline-block shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#cbd5e1]">
                CAMPUS EQUIPMENT SHARING
              </span>
            </div>

            <h1
              className="animate-fade-up font-serif text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.15] tracking-tight text-white"
              style={{ animationDelay: '160ms' }}
            >
              Unlock the labs &amp; studios that sit{' '}
              <span className="text-[#e0a82e] underline decoration-[#e0a82e]/60 decoration-2 underline-offset-4">
                idle
              </span>
              .
            </h1>

            <p
              className="animate-fade-up text-sm sm:text-[15px] leading-relaxed text-[#cbd5e1] max-w-lg"
              style={{ animationDelay: '240ms' }}
            >
              Yantrz helps campuses share lab equipment with verified access, fair allocation and a
              tamper-evident record of every decision.
            </p>
          </div>

          {/* 4 Stats Row with Count-Up */}
          <div
            ref={statsRef}
            className="animate-fade-up grid grid-cols-2 sm:grid-cols-4 gap-3"
            style={{ animationDelay: '320ms' }}
          >
            <div className="bg-[#0e141f] border border-[#1f2633] rounded-[3px] px-3.5 py-3">
              <span className="block font-serif text-xl font-bold text-white tabular-nums">
                {rolesCount}
              </span>
              <span className="block text-[11px] font-medium text-[#cbd5e1]">roles</span>
            </div>
            <div className="bg-[#0e141f] border border-[#1f2633] rounded-[3px] px-3.5 py-3">
              <span className="block font-serif text-xl font-bold text-white tabular-nums">
                {checksCount}
              </span>
              <span className="block text-[11px] font-medium text-[#cbd5e1]">eligibility checks</span>
            </div>
            <div className="bg-[#0e141f] border border-[#1f2633] rounded-[3px] px-3.5 py-3">
              <span className="block font-serif text-xl font-bold text-white tabular-nums">
                {tiersCount}
              </span>
              <span className="block text-[11px] font-medium text-[#cbd5e1]">trust tiers</span>
            </div>
            <div className="bg-[#0e141f] border border-[#1f2633] rounded-[3px] px-3.5 py-3">
              <span className="block font-serif text-xl font-bold text-[#e0a82e] tabular-nums">
                SHA-{shaCount}
              </span>
              <span className="block text-[11px] font-medium text-[#cbd5e1]">audit chain</span>
            </div>
          </div>

          {/* Mini "How it works" Timeline */}
          <div className="space-y-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#cbd5e1] block">
              How it works
            </span>

            <div className="relative">
              <div
                aria-hidden="true"
                className="hidden sm:block absolute top-3.5 left-4 right-4 h-[1.5px] bg-[#e0a82e]/80 animate-draw-x"
              />
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 relative">
                {TIMELINE_STEPS.map((step) => (
                  <div key={step.num} className="flex sm:flex-col items-start gap-2.5 sm:gap-1.5">
                    <span className="w-7 h-7 rounded-[3px] bg-[#06090f] border border-[#e0a82e] text-[#e0a82e] text-[11px] font-mono font-bold flex items-center justify-center shrink-0 relative z-10">
                      {step.num}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-white">{step.title}</p>
                      <p className="text-[11px] leading-snug text-[#cbd5e1] mt-0.5">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Live Access & Hardware Gates Preview Card */}
          <div
            ref={scoreRef}
            className="bg-[#0e141f] border border-[#1f2633] border-l-4 border-l-[#e0a82e] rounded-[3px] p-4 max-w-md"
          >
            <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#1f2633]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#cbd5e1]">
                Real-Time Access &amp; Hardware Gates
              </span>
              <span className="text-[10px] font-mono font-semibold text-[#e0a82e] bg-[#e0a82e]/10 border border-[#e0a82e]/30 px-2 py-0.5 rounded-[3px]">
                VERIFIED ACCESS
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              {ACCESS_GATES_PREVIEW.map((row, idx) => (
                <div
                  key={row.label}
                  className="animate-fade-up flex items-center justify-between text-[#cbd5e1]"
                  style={{ animationDelay: `${idx * 60}ms` }}
                >
                  <span>{row.label}</span>
                  <span className="font-mono font-semibold text-white">{row.status}</span>
                </div>
              ))}

              <div
                className="animate-fade-up flex items-center justify-between pt-2 mt-2 border-t border-[#1f2633] font-semibold text-white"
                style={{ animationDelay: `${ACCESS_GATES_PREVIEW.length * 60}ms` }}
              >
                <span>Pre-Flight Eligibility Checks</span>
                <span className="font-serif text-base font-bold text-[#e0a82e] tabular-nums">
                  {gatesTotalCount} / 6
                </span>
              </div>
            </div>
          </div>

          {/* Three Trust Points */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#e2e8f0]">
              <ShieldCheck className="w-4 h-4 text-[#e0a82e] shrink-0" strokeWidth={1.75} />
              <span>Credentials verified by people</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#e2e8f0]">
              <Scale className="w-4 h-4 text-[#e0a82e] shrink-0" strokeWidth={1.75} />
              <span>Fair weekly quotas &amp; FIFO queue</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#e2e8f0]">
              <Link2 className="w-4 h-4 text-[#e0a82e] shrink-0" strokeWidth={1.75} />
              <span>Hash-chained history</span>
            </div>
          </div>
        </div>
      </section>

      {/* RIGHT PANEL: High-Contrast Auth Card & Demo Selector (45% desktop, first on mobile) */}
      <section className="w-full md:w-[45%] bg-[#f2f3f5] text-[#23272e] p-6 sm:p-10 lg:px-12 lg:py-12 flex flex-col justify-center">
        <div className="max-w-md mx-auto w-full space-y-6">
          {/* Auth Card */}
          <div className="bg-white border border-[#c5cbd5] border-t-4 border-t-[#e0a82e] rounded-[3px] shadow-sm p-6">
            {/* Sliding Tab Switcher */}
            <div className="relative grid grid-cols-2 border-b border-[#e2e5ea] mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMessage(null);
                  setRegError(null);
                  setIsNewAccountPrompt(false);
                }}
                className={`py-2.5 text-xs font-semibold uppercase tracking-[0.1em] transition-colors ${
                  mode === 'login' ? 'text-[#23272e]' : 'text-[#525a66] hover:text-[#23272e]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMessage(null);
                  setRegError(null);
                  setIsNewAccountPrompt(false);
                }}
                className={`py-2.5 text-xs font-semibold uppercase tracking-[0.1em] transition-colors ${
                  mode === 'register' ? 'text-[#23272e]' : 'text-[#525a66] hover:text-[#23272e]'
                }`}
              >
                Create Account
              </button>

              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 w-1/2 h-[2px] bg-[#e0a82e] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: mode === 'login' ? 'translateX(0%)' : 'translateX(100%)',
                }}
              />
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4" noValidate>
                {errorMessage && (
                  <div
                    role="alert"
                    className="p-3 bg-[#fef2f2] border border-[#fecaca] rounded-[3px] text-[#991b1b] text-xs space-y-2"
                  >
                    <div className="flex items-start gap-2 font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                      <span>{errorMessage}</span>
                    </div>
                    {isNewAccountPrompt && (
                      <button
                        type="button"
                        onClick={() => {
                          setRegEmail(loginEmail);
                          setMode('register');
                          setErrorMessage(null);
                        }}
                        className="editorial-link text-xs font-semibold text-[#23272e]"
                      >
                        Create account with this email →
                      </button>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3a404a] mb-1.5"
                  >
                    University Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    placeholder="name@yantrz.edu"
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      setErrorMessage(null);
                      setIsNewAccountPrompt(false);
                    }}
                    className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] px-3 py-2.5 text-sm text-[#23272e] placeholder-[#6b7280] focus:bg-white focus:border-[#23272e] transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3a404a] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter password"
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        setErrorMessage(null);
                        setIsNewAccountPrompt(false);
                      }}
                      className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] px-3 py-2.5 pr-10 text-sm text-[#23272e] placeholder-[#6b7280] focus:bg-white focus:border-[#23272e] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 px-3 flex items-center text-[#525a66] hover:text-[#23272e]"
                    >
                      {showLoginPassword ? (
                        <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                      ) : (
                        <Eye className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-press w-full py-2.5 px-4 bg-[#06090f] hover:bg-[#1a2230] disabled:opacity-60 text-white text-sm font-semibold rounded-[3px] flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#e0a82e]" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-[#e0a82e]" strokeWidth={2} />
                  )}
                  <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5" noValidate>
                {regError && (
                  <div
                    role="alert"
                    className="p-3 bg-[#fef2f2] border border-[#fecaca] rounded-[3px] text-[#991b1b] text-xs flex items-start gap-2 font-medium"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                    <span>{regError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3a404a] mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    placeholder="e.g. Aarav Sharma"
                    value={regFullName}
                    onChange={(e) => {
                      setRegFullName(e.target.value);
                      setRegError(null);
                    }}
                    className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] px-3 py-2 text-sm text-[#23272e] placeholder-[#6b7280] focus:bg-white focus:border-[#23272e]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3a404a] mb-1"
                  >
                    University Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    placeholder="name@yantrz.edu"
                    value={regEmail}
                    onChange={(e) => {
                      setRegEmail(e.target.value);
                      setRegError(null);
                    }}
                    className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] px-3 py-2 text-sm text-[#23272e] placeholder-[#6b7280] focus:bg-white focus:border-[#23272e]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-role"
                    className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3a404a] mb-1"
                  >
                    Campus Role
                  </label>
                  <select
                    id="reg-role"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as UserRole)}
                    className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] px-3 py-2 text-sm text-[#23272e] font-medium focus:bg-white focus:border-[#23272e]"
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="researcher">Researcher</option>
                    <option value="owner">Equipment Owner</option>
                    <option value="manager">Lab Manager</option>
                    <option value="admin">System Admin</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3a404a] mb-1"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        placeholder="Min 4 chars"
                        value={regPassword}
                        onChange={(e) => {
                          setRegPassword(e.target.value);
                          setRegError(null);
                        }}
                        className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] px-3 py-2 pr-9 text-sm text-[#23272e] focus:bg-white focus:border-[#23272e]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                        className="absolute inset-y-0 right-0 px-2.5 flex items-center text-[#525a66] hover:text-[#23272e]"
                      >
                        {showRegPassword ? (
                          <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                        ) : (
                          <Eye className="w-4 h-4" strokeWidth={1.75} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-confirm"
                      className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3a404a] mb-1"
                    >
                      Confirm
                    </label>
                    <input
                      id="reg-confirm"
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      placeholder="Repeat"
                      value={regConfirmPassword}
                      onChange={(e) => {
                        setRegConfirmPassword(e.target.value);
                        setRegError(null);
                      }}
                      className="w-full bg-[#f8f9fa] border border-[#c5cbd5] rounded-[3px] px-3 py-2 text-sm text-[#23272e] focus:bg-white focus:border-[#23272e]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-press w-full py-2.5 px-4 bg-[#06090f] hover:bg-[#1a2230] disabled:opacity-60 text-white text-sm font-semibold rounded-[3px] flex items-center justify-center gap-2 mt-1"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#e0a82e]" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-[#e0a82e]" strokeWidth={2} />
                  )}
                  <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Try a Demo Account Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-5 h-[2px] bg-[#e0a82e] inline-block shrink-0" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#3a404a]">
                Try a demo account
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleSelectDemoCard(acc)}
                  className="editorial-card btn-press border-l-4 border-l-[#e0a82e] p-3 text-left flex flex-col justify-between gap-1"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-xs font-bold text-[#23272e]">
                      {ROLE_LABELS[acc.role]}
                    </span>
                    <span className="text-[10px] font-mono text-[#525a66] truncate">
                      {acc.full_name}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug text-[#454c57]">
                    {DEMO_DESCRIPTIONS[acc.role]}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[#4b5360] text-center pt-1">
            Demo data is fictional. AI only suggests; people decide.
          </p>
        </div>
      </section>
      </div>
    </div>
  );
}
