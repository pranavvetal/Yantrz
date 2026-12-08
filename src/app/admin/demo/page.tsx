// ============================================================
// Yantrz — Judge Demo Sandbox & Simulation Controls
// ============================================================

"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';
import { runOverdueCheck } from '@/lib/overdue';
import { getDB, saveDB } from '@/lib/db';
import { DEMO_ACCOUNTS } from '@/lib/seed';

export default function DemoControlsPage() {
  const router = useRouter();
  const {
    currentUser,
    login,
    resetData,
    refreshDB,
    logAudit,
    isMounted,
    users,
  } = useAppContext();

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  if (!isMounted) return null;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      <Navbar />

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-indigo-600 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-xl animate-in fade-in slide-in-from-bottom-2">
          {toastMessage}
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-white">Judge & Evaluator Sandbox</h1>
          <p className="text-xs text-slate-400 mt-1">
            Test automated overdue checks, cryptographic audit tampering, and instant role switching.
          </p>
        </div>

        {/* Quick Role Switcher */}
        <div className="bg-slate-800/80 border border-slate-700 rounded-3xl p-6 shadow-xl">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
            Available Users
          </h2>
          {users.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No users registered yet. Please create an account via the Sign In page.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {users.map((acc) => (
                <div
                  key={acc.id}
                  onClick={() => {
                    login(acc.id);
                    showToast(`Switched active user to ${acc.full_name} (${acc.role})`);
                  }}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                    currentUser?.id === acc.id
                      ? 'bg-indigo-950/80 border-indigo-500 font-bold'
                      : 'bg-slate-900/60 border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-white">{acc.full_name}</span>
                    <span className="text-[10px] font-mono text-indigo-400 uppercase">{acc.role}</span>
                  </div>
                  <p className="text-[10px] text-slate-400">{acc.email}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
