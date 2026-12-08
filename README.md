# Yantrz 🔬⚡

> **Campus Lab & Equipment Sharing Platform** — A trusted platform for university labs, academic makerspaces, and research facilities featuring verified eligibility, explainable fair-share allocation, live QR camera check-in with Supervisor PINs, progressive Trust Tiers, and a tamper-evident SHA-256 audit ledger.

## 🚀 Live Application
Visit the live site: [https://yantrz.onrender.com/](https://yantrz.onrender.com/)

---

## 🎯 Problem Identified
Academic institutions invest heavily in high-end equipment (CNC mills, CO2 laser cutters, SLA 3D printers, SEMs, RF analyzers, biosafety benches), yet access is bottlenecked by:
1. **Underutilization & Siloed Discovery:** Equipment sits idle while students and researchers lack unified availability and prerequisite visibility.
2. **Safety & Compliance Liability:** High-risk machinery requires verified training badges, pre-use inspections, and on-site supervision.
3. **Equipment Monopolisation:** Without fair allocation rules, repeat users can hoard peak slots while capstone teams are waitlisted indefinitely.
4. **Accountability Disputes:** Paper logbooks offer no baseline condition proof or tamper-evident record of usage and incidents.

---

## 👥 Target Audience
Yantrz supports six campus roles:
- **Student:** Discover eligible tools, upload safety certificates, and book equipment fairly.
- **Faculty:** Reserve research instruments and lab spaces.
- **Researcher:** Access specialized analytical and characterization hardware.
- **Equipment Owner:** List assets, set safety/tier gates and Supervisor PINs, manage fleet status, and review booking requests.
- **Lab Manager:** Verify uploaded safety certificates, grant prerequisite badges, monitor fairness signals, and review incidents.
- **System Admin:** Oversee campus-wide utilization analytics, audit integrity, and all resources.

---

## 💡 Proposed Solution & Core Workflows
**Yantrz** manages the full equipment lifecycle:
1. **Discovery & Pre-Flight Eligibility (`/` & `/resources/[id]`):**
   - Evaluates operational status, account standing, zero overdue holdings, minimum Trust Tier, verified prerequisite badge, and 30 hr/week fair-share cap before booking.
2. **Explainable Fair-Share Scoring & Waitlists:**
   - Priority formula: `Priority = PurposeWeight + FairShareScore - (WeeklyHours * 2) - (NoShows * 15)`
   - Automatically detects overlapping bookings and daily caps (`max_per_day`), placing overflow requests onto an ordered waitlist that auto-promotes on cancellation.
3. **Human-in-the-Loop Owner Review (`/owner`):**
   - Owners/Managers approve, reject, or waitlist requests with mandatory written reasons logged to the audit chain.
4. **Live QR Camera Check-in & Supervisor PIN (`/checkin`):**
   - Scan machine QR placards (`/resources/[id]/qr`) using the live camera scanner (`html5-qrcode`) or upload a QR image.
   - Complete the pre-use safety checklist and upload a mandatory baseline condition photo.
   - High-containment assets require the resource's configured **Supervisor PIN** (viewable and rotatable by staff in `/owner`).
5. **Side-by-Side Return Inspection & Progressive Trust Tiers (`/return` & `/trust`):**
   - Compare return condition against check-in baseline photos, report anomalies, or request session extensions.
   - On-time returns, clean condition reports, and verified badges automatically advance users across **Tier 0 → Tier 1 → Tier 2 → Tier 3** (and open incidents cap tier at 0 until resolved).
6. **Cryptographic SHA-256 Audit Ledger (`/audit`):**
   - Every action is linked in an append-only `prev_hash` → SHA-256 `hash` chain with one-click integrity verification and tamper detection.

---

## 🧪 Demo Quick Start (`/login`)
Visit `/login` and use the one-click **Demo Quick Sign-In** buttons for any role:

| Role | Demo User | Email |
| :--- | :--- | :--- |
| **Student** | Aarav Sharma | `student@yantrz.edu` |
| **Faculty** | Dr. Meera Kulkarni | `faculty@yantrz.edu` |
| **Researcher** | Rohan Deshmukh | `researcher@yantrz.edu` |
| **Owner** | Prof. Kavita Nair | `owner@yantrz.edu` |
| **Manager** | Vikram Malhotra | `manager@yantrz.edu` |
| **Admin** | Priya Rao | `admin@yantrz.edu` |

### Local Development
```bash
npm install
npm run dev
```

Run tests:
```bash
npm test
```

---

## 🏛️ Technology Stack
- **Framework:** Next.js 14 (App Router), React 18, TypeScript
- **Styling & UI:** Tailwind CSS, Recharts, `lucide-react`, `react-hot-toast`
- **QR Code & Camera Scanning:** `qrcode`, `html5-qrcode`
- **Cryptography:** Web Crypto API & Node.js `crypto` (SHA-256 Merkle hash chain)
- **Persistence:** Next.js API routes (`/api/db`, `/api/resources`) backed by atomic JSON storage (`data/labloop.json`), `localStorage` cross-tab sync, and optional PostgreSQL (`pg` + `schema.sql`)

---

## ⚠️ Assumptions & Limitations
- **Auth Mode:** Built for campus demo/evaluation; registration passwords are stored in browser `localStorage` rather than institutional SSO.
- **Storage:** Uses `data/labloop.json` with `localStorage` fallback out of the box; PostgreSQL (`DATABASE_URL`) syncs `users` and `resources`.
- **Notifications & Hardware:** Notifications are delivered in-app (`/notifications`), and equipment interlocks are enforced digitally via QR scan, photo proof, and Supervisor PIN rather than physical IoT relays.
