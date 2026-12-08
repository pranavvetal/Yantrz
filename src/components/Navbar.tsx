// ============================================================
// Yantrz — Responsive Role-Aware Navigation
// ============================================================

"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import { useAppContext } from '@/lib/context';
import { User } from '@/lib/types';

interface NavbarProps {
  currentUser?: User | null;
  onSwitchUser?: (user: User) => void;
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

export const Navbar: React.FC<NavbarProps> = () => {
  const router = useRouter();
  const pathname = usePathname();
  const {
    currentUser,
    logout,
    notifications,
    markNotificationRead,
  } = useAppContext();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);

  const unreadNotifs = notifications.filter(
    (n) => n.user_id === currentUser?.id && !n.is_read
  );

  const role = currentUser?.role || 'student';

  const navLinks = [
    { name: 'Discovery', path: '/', roles: ['student', 'faculty', 'researcher', 'owner', 'manager', 'admin'] },
    { name: 'My Bookings', path: '/my-bookings', roles: ['student', 'faculty', 'researcher', 'owner'] },
    { name: 'Owner Portal', path: '/owner', roles: ['owner', 'manager', 'admin'] },
    { name: 'Check-in & Out', path: '/checkin', roles: ['student', 'faculty', 'researcher', 'owner'] },
    { name: 'Incidents', path: '/owner/incidents', roles: ['owner', 'manager', 'admin'] },
    { name: 'Verifications', path: '/manager/verifications', roles: ['manager', 'admin'] },
    { name: 'Insights', path: '/admin/insights', roles: ['manager', 'admin'] },
    { name: 'Trust & Safety', path: '/trust', roles: ['student', 'faculty', 'researcher', 'owner', 'manager', 'admin'] },
    { name: 'Audit Trail', path: '/audit', roles: ['student', 'faculty', 'researcher', 'owner', 'manager', 'admin'] },
  ].filter((link) => link.roles.includes(role));

  const roleBadgeClass: Record<string, string> = {
    student: 'bg-[#f2f3f5] text-[#23272e] border-[#c5cbd5]',
    faculty: 'bg-[#fef7e6] text-[#7c5608] border-[#ecd18d]',
    researcher: 'bg-[#eef2f6] text-[#23272e] border-[#c5cbd5]',
    owner: 'bg-[#fef7e6] text-[#7c5608] border-[#e0a82e]',
    manager: 'bg-[#23272e] text-white border-[#23272e]',
    admin: 'bg-[#23272e] text-[#e0a82e] border-[#23272e]',
  };

  const handleNavigate = (path: string) => {
    router.push(path);
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <nav className="bg-white border-b border-[#c5cbd5] sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo & Desktop Nav Links */}
          <div className="flex items-center">
            <button
              type="button"
              className="flex-shrink-0 flex items-center gap-2.5 mr-6 text-left"
              onClick={() => handleNavigate('/')}
            >
              <Image
                src="/logo.png"
                alt="Yantrz logo"
                width={32}
                height={32}
                className="w-8 h-8 rounded-[3px] object-contain bg-[#06090f] p-0.5 border border-[#23272e]"
              />
              <span className="font-serif text-lg font-bold tracking-tight text-[#23272e] leading-none">
                Yantrz
              </span>
            </button>

            <div className="hidden lg:flex lg:items-center lg:space-x-1">
              {navLinks.map((link) => {
                const isActive = pathname === link.path;
                return (
                  <button
                    key={link.path}
                    type="button"
                    onClick={() => handleNavigate(link.path)}
                    className={`editorial-link px-2.5 py-2 text-xs transition-colors ${
                      isActive
                        ? 'editorial-link-active font-semibold text-[#23272e]'
                        : 'font-medium text-[#4b5360] hover:text-[#23272e]'
                    }`}
                  >
                    {link.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center space-x-3">
            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                className="relative p-2 rounded-[3px] text-[#4b5360] hover:text-[#23272e] hover:bg-[#f2f3f5] transition-colors"
                aria-label="View notifications"
              >
                <Bell className="w-4 h-4" strokeWidth={1.75} />
                {unreadNotifs.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-[#e0a82e] text-[#23272e] text-[10px] font-bold rounded-[3px] flex items-center justify-center">
                    {unreadNotifs.length}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="animate-fade-up absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#c5cbd5] rounded-[3px] shadow-lg z-50 p-3">
                  <div className="flex items-center justify-between pb-2 border-b border-[#e5e8ee] px-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#23272e]">
                      Notifications
                    </span>
                    <span className="text-[11px] text-[#4b5360] font-medium">
                      {unreadNotifs.length} unread
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#e5e8ee] my-1">
                    {notifications.filter((n) => n.user_id === currentUser?.id).length === 0 ? (
                      <p className="text-xs text-[#525a66] py-6 text-center">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications
                        .filter((n) => n.user_id === currentUser?.id)
                        .slice(0, 5)
                        .map((notif) => (
                          <div
                            key={notif.id}
                            className={`p-2.5 text-xs transition-colors ${
                              notif.is_read
                                ? 'text-[#525a66]'
                                : 'bg-[#fef7e6]/60 text-[#23272e] font-medium border-l-2 border-l-[#e0a82e]'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <span className="font-semibold text-[#23272e]">{notif.title}</span>
                              <span className="text-[10px] text-[#525a66] font-mono">
                                {new Date(notif.created_at).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#454c57] mt-1 leading-relaxed">
                              {notif.message}
                            </p>
                            {!notif.is_read && (
                              <button
                                type="button"
                                onClick={() => markNotificationRead(notif.id)}
                                className="editorial-link text-[10px] font-semibold text-[#23272e] mt-1.5"
                              >
                                Mark read
                              </button>
                            )}
                          </div>
                        ))
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifDropdownOpen(false);
                      handleNavigate('/notifications');
                    }}
                    className="w-full text-center py-2 text-xs text-[#23272e] font-semibold hover:bg-[#f2f3f5] rounded-[3px] border-t border-[#e5e8ee] transition-colors"
                  >
                    Open Notification Center →
                  </button>
                </div>
              )}
            </div>

            {/* User Profile Info & Logout */}
            {currentUser ? (
              <div className="flex items-center gap-2.5 pl-3 border-l border-[#d0d5dd]">
                <button
                  type="button"
                  onClick={() => handleNavigate('/profile')}
                  className="hidden sm:block text-left hover:opacity-80 transition-opacity"
                >
                  <p className="text-xs font-semibold text-[#23272e] leading-tight">
                    {currentUser.full_name || currentUser.name}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className={`text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-[3px] border ${
                        roleBadgeClass[currentUser.role] || 'bg-[#f2f3f5] text-[#23272e] border-[#c5cbd5]'
                      }`}
                    >
                      {currentUser.role}
                    </span>
                    <span className="text-[10px] font-medium text-[#4b5360]">
                      Tier {currentUser.trust_tier}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout"
                  className="btn-press p-1.5 text-[#4b5360] hover:text-[#991b1b] rounded-[3px] hover:bg-[#fef2f2] transition-colors"
                  aria-label="Logout"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => router.push('/login')}
                className="btn-press bg-[#23272e] hover:bg-[#171a1f] text-white text-xs font-semibold px-3.5 py-2 rounded-[3px]"
              >
                Sign In
              </button>
            )}

            {/* Mobile Hamburger Button */}
            <div className="flex items-center lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-[3px] text-[#4b5360] hover:text-[#23272e] hover:bg-[#f2f3f5]"
                aria-label="Open navigation menu"
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" strokeWidth={1.75} />
                ) : (
                  <Menu className="h-5 w-5" strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#c5cbd5] bg-white px-4 pt-3 pb-5 space-y-1">
          {navLinks.map((link) => {
            const isActive = pathname === link.path;
            return (
              <button
                key={link.path}
                type="button"
                onClick={() => handleNavigate(link.path)}
                className={`w-full text-left px-3 py-2 rounded-[3px] text-sm transition-colors ${
                  isActive
                    ? 'bg-[#f2f3f5] border-l-2 border-l-[#e0a82e] text-[#23272e] font-semibold'
                    : 'text-[#4b5360] hover:text-[#23272e] hover:bg-[#f8f9fa]'
                }`}
              >
                {link.name}
              </button>
            );
          })}
        </div>
      )}
    </nav>
  );
};
