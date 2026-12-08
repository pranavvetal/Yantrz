# Yantrz

> **Campus Lab & Equipment Sharing Platform** — A trusted platform for university labs, academic makerspaces, and research facilities featuring verified eligibility, explainable fair-share allocation, role-gated QR placard generation & live QR camera check-in/out with server-verified Supervisor PINs, progressive Trust Tiers, and a tamper-evident SHA-256 audit ledger.

- **Chosen Vertical:** Campus (Academic Lab Operations & Campus Automation)
- **Live Application:** [https://yantrz.onrender.com/](https://yantrz.onrender.com/)

---

## Problem Identified

Academic institutions invest heavily in high-end equipment (CNC mills, CO2 laser cutters, SLA 3D printers, FPGA & logic analyzers, embedded test benches, and analytical instruments), yet access is bottlenecked by:

1. **Underutilization & Siloed Discovery:** Equipment sits idle while students and researchers lack unified availability and prerequisite visibility.
2. **Safety & Compliance Liability:** High-risk machinery requires verified training badges, pre-use inspections, and on-site supervision.
3. **Equipment Monopolisation:** Without fair allocation rules, repeat users can hoard peak slots while capstone teams are waitlisted indefinitely.
4. **Accountability Disputes:** Paper logbooks offer no baseline condition proof or tamper-evident record of usage and incidents.

---

## Target Audience

Yantrz supports six campus roles with server-enforced permissions (`can()`):

- **Student:** Discover eligible tools, upload safety certificates, book equipment fairly, and scan QR placards for check-in/out.
- **Faculty:** Reserve research instruments and lab spaces.
- **Researcher:** Access specialized analytical and characterization hardware.
- **Equipment Owner:** List assets, generate/print hardware QR placards, set safety/tier gates and Supervisor PINs, manage fleet status, and approve/reject booking requests.
- **Lab Manager:** Verify uploaded safety certificates, grant prerequisite badges, oversee fleet & QR placards, review insights, and resolve incidents.
- **System Admin:** Oversee campus-wide utilization analytics, audit integrity, and all resources.

---

## Proposed Solution & Core Workflows

1. **Discovery & Pre-Flight Eligibility (`/` & `/resources/[id]`):**
   - Evaluates 6 deterministic checks before booking: resource operational status, account standing, zero overdue holdings, minimum Trust Tier, verified prerequisite badge, and the 30 hr/week fair-share cap.
2. **Explainable Fair-Share Quotas & Waitlists:**
   - Enforces a 30 hr/week fair-share cap, per-resource daily caps (`max_per_day`, shared across team groups), operating hours, max duration, and overlap conflict detection.
   - Automatically places overflow requests onto a first-come, first-served waitlist that auto-promotes on cancellation with nearest-free-slot suggestions.
3. **Human-in-the-Loop Owner Review (`/owner`):**
   - Owners/Managers approve, reject, or waitlist requests with mandatory written reasons logged to the audit chain.
4. **Role-Gated QR Generation & Live QR Check-in/Out:**
   - **Generate QR Placards (`/resources/[id]/qr`):** Restricted to **Owner**, **Manager**, and **Admin** (accessible from **Owner Portal → Fleet Control** or the resource detail page).
   - **Scan QR to Check-In (`/checkin`):** Borrowers scan the machine QR placard via live camera (`html5-qrcode`) or QR image upload, complete the pre-use safety checklist, upload a baseline condition photo (PNG/JPG, max 2 MB), and verify the server-checked **Supervisor PIN** for high-containment equipment.
   - **Check-Out & Return Inspection (`/return`):** Compare return condition side-by-side against check-in baseline photos, report anomalies, or request session extensions.
5. **Progressive Trust Tiers & Incident Governance (`/trust` & `/owner/incidents`):**
   - On-time returns, clean condition reports, and verified badges advance users across **Tier 0 → Tier 1 → Tier 2 → Tier 3**; open incidents or repeated no-shows cap tier at `0` until resolved.
6. **Cryptographic SHA-256 Audit Ledger (`/audit`):**
   - Every action is linked in an append-only `prev_hash` → SHA-256 `hash` chain with one-click integrity verification and tamper detection.

---

## Security & Reliability

- **Authentication & Sessions:** Server-side `scrypt` password hashing, `httpOnly` HMAC-SHA256 session cookies (`yantrz_session`), and in-memory login rate limiting (`10` attempts/min).
- **Server-Side Authorization:** API routes (`/api/db`, `/api/resources`, `/api/resources/[id]`, `/api/checkin/verify-pin`) enforce session authentication (`401`), `can()` role permissions (`403`), schema validation (`400`/`413`), and strip `supervisor_pin` from non-staff responses.
- **Upload Validation:** Certificate and condition photo uploads are restricted to PDF/PNG/JPG under `2 MB` on both client and server.
- **Security Headers:** Configured `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin`.

---

## Demo Quick Start (`/login`)

Visit `/login` and use the one-click **Demo Quick Sign-In** buttons (password: `demo-access`):

| Role | Demo User | Email |
| :--- | :--- | :--- |
| **Student** | Aarav Sharma | `student@yantrz.edu` |
| **Faculty** | Dr. Meera Kulkarni | `faculty@yantrz.edu` |
| **Researcher** | Rohan Deshmukh | `researcher@yantrz.edu` |
| **Owner** | Prof. Kavita Nair | `owner@yantrz.edu` |
| **Manager** | Vikram Malhotra | `manager@yantrz.edu` |
| **Admin** | Priya Rao | `admin@yantrz.edu` |

### Running Locally

```bash
npm install
npm run dev
```

### Verification & Tests

```bash
# Run automated test suite (25 tests across 9 suites)
npm test

# Typecheck, lint, and production build
npx tsc --noEmit
npm run lint
npm run build
npm start
```

---

## Technology Stack

- **Framework:** Next.js 14 (App Router), React 18, TypeScript
- **Styling & UI:** Tailwind CSS, Recharts (dynamically loaded), `lucide-react`, `react-hot-toast`
- **QR Code & Camera Scanning:** `qrcode`, `html5-qrcode`
- **Cryptography & Auth:** Node.js `crypto` (`scrypt`, HMAC-SHA256, `timingSafeEqual`) & Web Crypto API (SHA-256 Merkle hash chain)
- **Persistence:** Next.js API routes backed by atomic JSON storage (`data/labloop.json` with automatic startup seeding), `localStorage` cross-tab sync, and optional PostgreSQL (`pg` + `schema.sql`)

---

## Assumptions & Limitations

- **Auth Mode:** Institutional SSO (SAML/OIDC) is simulated via demo quick-sign-in accounts (`demo-access`) alongside local email/password registration backed by server-side `scrypt` hashing and `httpOnly` session cookies.
- **Storage:** Uses `data/labloop.json` with automatic demo seeding when empty and browser `localStorage` fallback; optional PostgreSQL (`DATABASE_URL`) syncs `users` and `resources`.
- **Notifications & Hardware:** Notifications are delivered in-app (`/notifications`), and equipment interlocks are enforced digitally via QR placard scan, photo proof, and server-verified Supervisor PIN rather than physical IoT relays.
