// ============================================================
// Yantaz — PostgreSQL Database Connector & Client
// ============================================================
// Supports connection to any production SQL database (Postgres, Neon, Supabase, RDS)
// via DATABASE_URL environment variable, with automatic fallback to JSON store.
// ============================================================

import { LabloopDB } from './db';

export function hasPostgresConfig(): boolean {
  // Accept both "postgresql://" and "postgres://" URL schemes
  const url = process.env.DATABASE_URL || '';
  return Boolean(url && (url.startsWith('postgresql://') || url.startsWith('postgres://')));
}

/**
 * Fetch DB state from PostgreSQL if DATABASE_URL is configured,
 * otherwise returns null to let the server-store use file persistence.
 */
export async function fetchPostgresDB(): Promise<LabloopDB | null> {
  if (!hasPostgresConfig()) return null;

  try {
    // Dynamic import of pg to prevent errors if pg is not installed in local offline mode
    const pg = await import('pg');
    const pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });

    const client = await pool.connect();
    try {
      // Query core tables to build LabloopDB state
      const usersRes = await client.query('SELECT * FROM users');
      const resourcesRes = await client.query('SELECT * FROM resources');
      const bookingsRes = await client.query('SELECT * FROM bookings');
      const waitlistRes = await client.query('SELECT * FROM waitlist');
      const auditRes = await client.query('SELECT * FROM audit_logs ORDER BY timestamp ASC');
      const badgesRes = await client.query('SELECT * FROM badges');
      const userBadgesRes = await client.query('SELECT * FROM user_badges');
      const groupsRes = await client.query('SELECT * FROM groups');
      const reportsRes = await client.query('SELECT * FROM condition_reports');
      const incidentsRes = await client.query('SELECT * FROM incidents');
      const notificationsRes = await client.query('SELECT * FROM notifications');
      const certificatesRes = await client.query('SELECT * FROM certificates');

      client.release();
      await pool.end();

      return {
        version: 1,
        badges: badgesRes.rows,
        user_badges: userBadgesRes.rows,
        users: usersRes.rows,
        groups: groupsRes.rows,
        resources: resourcesRes.rows,
        bookings: bookingsRes.rows,
        waitlist: waitlistRes.rows,
        condition_reports: reportsRes.rows,
        incidents: incidentsRes.rows,
        notifications: notificationsRes.rows,
        audit_logs: auditRes.rows,
        certificates: certificatesRes.rows,
      };
    } catch (queryErr) {
      client.release();
      await pool.end();
      console.warn('[postgres] Query failed, falling back to local store:', queryErr);
      return null;
    }
  } catch (err) {
    console.warn('[postgres] Connection failed, falling back to local store:', err);
    return null;
  }
}

/**
 * Persist database updates to PostgreSQL if DATABASE_URL is configured.
 */
export async function savePostgresDB(patch: Partial<LabloopDB>): Promise<boolean> {
  if (!hasPostgresConfig()) return false;

  try {
    const pg = await import('pg');
    const pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });

    const client = await pool.connect();
    try {
      // If patch contains users, upsert users
      if (patch.users) {
        for (const u of patch.users) {
          await client.query(
            `INSERT INTO users (id, email, full_name, role, avatar_url, trust_tier, fair_share_score, credits, no_show_count, weekly_booked_hours, on_time_returns, clean_condition_reports, open_incidents, good_standing, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW())
             ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, role = EXCLUDED.role, credits = EXCLUDED.credits, trust_tier = EXCLUDED.trust_tier, updated_at = NOW()`,
            [u.id, u.email, u.full_name, u.role, u.avatar_url || null, u.trust_tier, u.fair_share_score, u.credits, u.no_show_count, u.weekly_booked_hours, u.on_time_returns, u.clean_condition_reports, u.open_incidents, u.good_standing, u.created_at]
          );
        }
      }

      // If patch contains resources, upsert resources
      if (patch.resources) {
        for (const r of patch.resources) {
          await client.query(
            `INSERT INTO resources (id, owner_id, manager_id, name, category, description, location, image_url, specs, hourly_rate, deposit_amount, max_per_day, max_booking_hours, operating_hours, required_badge_id, requires_supervisor, min_trust_tier, rules, usage_checklist, status, is_active, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, NOW())
             ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, status = EXCLUDED.status, hourly_rate = EXCLUDED.hourly_rate, updated_at = NOW()`,
            [r.id, r.owner_id, r.manager_id || null, r.name, r.category, r.description, r.location, r.image_url || null, JSON.stringify(r.specs || {}), r.hourly_rate, r.deposit_amount, r.max_per_day, r.max_booking_hours, JSON.stringify(r.operating_hours || {}), r.required_badge_id || null, r.requires_supervisor, r.min_trust_tier, r.rules, r.usage_checklist || [], r.status, r.is_active, r.created_at]
          );
        }
      }

      client.release();
      await pool.end();
      return true;
    } catch (sqlErr) {
      client.release();
      await pool.end();
      console.error('[postgres] Upsert failed:', sqlErr);
      return false;
    }
  } catch (err) {
    console.error('[postgres] Pool connection failed:', err);
    return false;
  }
}
