// ============================================================
// Yantaz — Production Database Seed & Setup
// ============================================================

import {
  Badge,
  UserBadge,
  Group,
  User,
  Resource,
  Booking,
  WaitlistEntry,
  ConditionReport,
  Incident,
  Notification,
  AuditLog,
  Certificate,
} from './types';

export const DEMO_ACCOUNTS = [];

export const seedBadges: Badge[] = [
  {
    id: 'badge-laser_safety_l2',
    name: 'Laser Safety Level 2',
    description: 'Certified for high-power Class 4 industrial laser systems and ventilation protocols.',
    issued_by: 'Campus Radiation & Optical Safety Office',
    valid_days: 365,
  },
  {
    id: 'badge-makerspace_general',
    name: 'Makerspace General Orientation',
    description: 'Basic safety training for workshop tools, rapid prototyping, and emergency stops.',
    issued_by: 'University Makerspace Guild',
    valid_days: 730,
  },
  {
    id: 'badge-biosafety_l1',
    name: 'Biosafety Level 1 Training',
    description: 'Standard protocol for bio-containment, incubator sanitization, and chemical hygiene.',
    issued_by: 'Department of Bioengineering Safety',
    valid_days: 365,
  },
  {
    id: 'badge-imaging_cert',
    name: 'High-Res Optical Imaging Certification',
    description: 'Operation of hyperspectral detectors, optical alignment, and cryo-cooler monitoring.',
    issued_by: 'Nanotechnology Characterization Center',
    valid_days: 365,
  },
  {
    id: 'badge-electronics_basic',
    name: 'ESD & Electronics Workbench Safety',
    description: 'High-voltage oscilloscope grounding, soldering ventilation, and electrostatic protection.',
    issued_by: 'Electrical & Computer Engineering Labs',
    valid_days: 730,
  },
];

export const seedUsers: User[] = [];
export const seedUserBadges: UserBadge[] = [];
export const seedGroups: Group[] = [];
export const seedResources: Resource[] = [];
export const seedBookings: Booking[] = [];
export const seedWaitlist: WaitlistEntry[] = [];
export const seedConditionReports: ConditionReport[] = [];
export const seedIncidents: Incident[] = [];
export const seedNotifications: Notification[] = [];
export const seedCertificates: Certificate[] = [];

export const seedAuditLogs: AuditLog[] = [
  {
    id: 'log-1',
    action: 'SYSTEM_GENESIS',
    entity: 'system',
    entity_id: 'genesis',
    performed_by: null,
    reason: 'Yantaz database initialized with immutable SHA-256 hash chain.',
    payload: { version: '1.0.0', status: 'ready' },
    timestamp: new Date().toISOString(),
    prev_hash: '0000000000000000000000000000000000000000000000000000000000000000',
    hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  },
];

export function getSeedData() {
  return {
    version: 1,
    badges: seedBadges,
    user_badges: seedUserBadges,
    users: seedUsers,
    groups: seedGroups,
    resources: seedResources,
    bookings: seedBookings,
    waitlist: seedWaitlist,
    condition_reports: seedConditionReports,
    incidents: seedIncidents,
    notifications: seedNotifications,
    audit_logs: seedAuditLogs,
    certificates: seedCertificates,
  };
}
