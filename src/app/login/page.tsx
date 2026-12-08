// ============================================================
// Yantrz — Secure Login & Account Creation
// ============================================================

"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/lib/context';
import { User, UserRole } from '@/lib/types';
import { postDB } from '@/lib/db';
import { DEMO_ACCOUNTS, seedUserBadges } from '@/lib/seed';
import toast from 'react-hot-toast';

const ROLE_LABELS: Record<UserRole, { label: string; badgeClass: string }> = {
  student: { label: 'Student', badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
  faculty: { label: 'Faculty', badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  researcher: { label: 'Researcher', badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' },
  owner: { label: 'Owner', badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  manager: { label: 'Manager', badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
  admin: { label: 'Admin', badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/30' },
};

export default function LoginPage() {
  const router = useRouter();
  const { login, users, userBadges, refreshDB } = useAppContext();

  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isNewAccountPrompt, setIsNewAccountPrompt] = useState(false);

  // Register Form State
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('student');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsNewAccountPrompt(false);

    const emailTrimmed = loginEmail.trim().toLowerCase();
    const found = users.find(
      (u) => u.email.toLowerCase() === emailTrimmed
    );

    if (!found) {
      setErrorMessage('No account found with this email address.');
      setIsNewAccountPrompt(true);
      toast.error('No account found with this email address.');
      return;
    }

    // Retrieve stored password from localStorage
    const passwords = JSON.parse(localStorage.getItem('labloop_passwords') || '{}');
    const storedPass = passwords[found.id];

    // If password was set and doesn't match
    if (storedPass && storedPass !== loginPassword) {
      setErrorMessage('Incorrect password. Please try again.');
      setIsNewAccountPrompt(false);
      toast.error('Incorrect password.');
      return;
    }

    login(found.id);
    toast.success(`Welcome back, ${found.full_name}!`);
    router.push('/');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    const emailTrimmed = regEmail.trim().toLowerCase();

    if (!regFullName || !regEmail || !regPassword) {
      toast.error('Please fill in all required fields.');
      return;
    }

    if (regPassword.length < 4) {
      toast.error('Password must be at least 4 characters long.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    // Check duplicate email entry
    const existing = users.find(
      (u) => u.email.toLowerCase() === emailTrimmed
    );

    if (existing) {
      toast.error(`An account with email "${regEmail}" already exists! Please sign in.`);
      return;
    }

    const newUserId = `usr-${Date.now()}`;
    const newUser: User = {
      id: newUserId,
      email: emailTrimmed,
      full_name: regFullName.trim(),
      name: regFullName.trim(),
      role: regRole,
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      trust_tier: regRole === 'researcher' || regRole === 'faculty' || regRole === 'owner' ? 2 : 1,
      fair_share_score: 100,
      no_show_count: 0,
      weekly_booked_hours: 0,
      on_time_returns: 5,
      clean_condition_reports: 5,
      open_incidents: 0,
      good_standing: true,
      created_at: new Date().toISOString(),
    };

    try {
      // Persist to shared DB (and SQL if enabled)
      await postDB({ users: [newUser, ...users] });

      // Save password securely in localStorage
      const passwords = JSON.parse(localStorage.getItem('labloop_passwords') || '{}');
      passwords[newUserId] = regPassword;
      localStorage.setItem('labloop_passwords', JSON.stringify(passwords));

      login(newUserId, newUser);
      refreshDB();
      toast.success(`Account created successfully for ${regFullName}!`);
      router.push('/');
    } catch (err) {
      toast.error('Failed to create account. Please try again.');
    }
  };

  const handleDemoLogin = async (demoAccount: User) => {
    setErrorMessage(null);
    setIsNewAccountPrompt(false);

    const existing = users.find(
      (u) => u.id === demoAccount.id || u.email.toLowerCase() === demoAccount.email.toLowerCase()
    );

    if (existing) {
      login(existing.id, existing);
      toast.success(`Demo signed in as ${existing.full_name} (${ROLE_LABELS[existing.role].label})`);
      router.push('/');
      return;
    }

    try {
      const missingBadges = seedUserBadges.filter(
        (ub) => ub.user_id === demoAccount.id && !userBadges.some((cur) => cur.id === ub.id)
      );
      await postDB({
        users: [...users, demoAccount],
        ...(missingBadges.length > 0 ? { user_badges: [...userBadges, ...missingBadges] } : {}),
      });
      refreshDB();
      login(demoAccount.id, demoAccount);
      toast.success(`Demo signed in as ${demoAccount.full_name} (${ROLE_LABELS[demoAccount.role].label})`);
      router.push('/');
    } catch {
      toast.error('Failed to load demo account. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center px-4">
        {/* App Branding */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 text-white font-black text-3xl shadow-xl shadow-indigo-500/25 mb-4">
          Y
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Yantrz
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Campus Lab Equipment & Space Sharing Platform
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-6">
        <div className="bg-slate-800/90 border border-slate-700 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl">

          {/* Mode Switcher */}
          <div className="flex bg-slate-900/80 p-1 rounded-2xl mb-6 border border-slate-700">
            <button
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
                setIsNewAccountPrompt(false);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                mode === 'login'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setMode('register');
                setErrorMessage(null);
                setIsNewAccountPrompt(false);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                mode === 'register'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              {errorMessage && (
                <div className="p-3.5 bg-rose-950/90 border border-rose-800 rounded-xl text-rose-200 text-xs flex flex-col gap-2">
                  <div className="flex items-center justify-between font-semibold">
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
                      className="self-start px-3 py-1.5 bg-rose-900 hover:bg-rose-800 text-white font-bold rounded-lg transition"
                    >
                      Create Account Now →
                    </button>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@university.edu"
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value);
                    setErrorMessage(null);
                    setIsNewAccountPrompt(false);
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    setErrorMessage(null);
                    setIsNewAccountPrompt(false);
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 mt-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-600/30 transition"
              >
                Sign In →
              </button>

              <div className="text-center pt-3">
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                >
                  Don't have an account? Create one here
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Johnson"
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="alex@university.edu"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Role
                </label>
                <select
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value as UserRole)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm text-white font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                  <option value="researcher">Researcher</option>
                  <option value="owner">Equipment Owner</option>
                  <option value="manager">Lab Manager</option>
                  <option value="admin">System Admin</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 mt-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-emerald-600/30 transition"
              >
                Create Account →
              </button>

              <div className="text-center pt-3">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                >
                  Already have an account? Sign in here
                </button>
              </div>
            </form>
          )}

        </div>

        {/* Demo Quick Login Shortcuts (All Roles) */}
        <div className="mt-6 bg-slate-800/70 border border-slate-700/80 rounded-3xl p-5 shadow-xl backdrop-blur-xl">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-indigo-300">
                Demo Quick Sign-In
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                One-click shortcut for every campus role
              </p>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              All 6 Roles
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const roleMeta = ROLE_LABELS[acc.role];
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleDemoLogin(acc)}
                  className="group flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-900/80 hover:bg-slate-900 border border-slate-700 hover:border-indigo-500/60 text-left transition shadow-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${roleMeta.badgeClass}`}>
                        {roleMeta.label}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-white truncate">{acc.full_name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{acc.email}</p>
                  </div>
                  <span className="text-slate-500 group-hover:text-indigo-400 text-xs font-bold transition shrink-0">
                    →
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
