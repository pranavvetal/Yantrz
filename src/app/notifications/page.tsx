// ============================================================
// Yantrz — Notification Center & Email Previews
// ============================================================

"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/lib/context';

export default function NotificationsPage() {
  const router = useRouter();
  const {
    currentUser,
    notifications,
    markNotificationRead,
    isMounted,
  } = useAppContext();

  const myNotifications = notifications.filter((n) => n.user_id === currentUser?.id);

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full flex-1">
        <div className="flex items-center justify-between pb-6 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Notification & Dispatch Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Automated notifications for approvals, reminders, waitlist promotions, and overdue holdings.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-400">
            {myNotifications.filter((n) => !n.is_read).length} Unread
          </span>
        </div>

        <div className="mt-8 space-y-3">
          {myNotifications.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-xs text-slate-400">
              No notifications dispatched to your account yet.
            </div>
          ) : (
            myNotifications.map((notif) => (
              <div
                key={notif.id}
                className={`p-5 rounded-2xl border transition-all ${
                  notif.is_read
                    ? 'bg-white border-slate-200 text-slate-600'
                    : 'bg-indigo-50/50 border-indigo-200 text-slate-900 shadow-xs'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{notif.title}</span>
                    {!notif.is_read && (
                      <span className="bg-indigo-600 text-white text-[9px] font-bold px-2 py-0.2 rounded-full uppercase">
                        New
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {new Date(notif.created_at).toLocaleString()}
                  </span>
                </div>

                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  {notif.message}
                </p>

                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex gap-2">
                    {notif.link && (
                      <button
                        onClick={() => router.push(notif.link!)}
                        className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800"
                      >
                        Navigate to Target →
                      </button>
                    )}
                  </div>

                  {!notif.is_read && (
                    <button
                      onClick={() => markNotificationRead(notif.id)}
                      className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      Mark as Read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
