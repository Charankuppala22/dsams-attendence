# DSAMS Security Review Report

## 1. Backend & Architecture Discovery
- **Framework:** Next.js `14.2.23` (`output: "export"` static export)
- **Language:** JavaScript / React `18.3.1`
- **API Architecture:** Client-side static application (`app/api` contains no server-side route handlers; data & auth are managed in `lib/storage.js` via `window.localStorage`)
- **Authentication Mechanism:** Client-side `localStorage` session object (`dsamsAuth`) with 2-hour (`SESSION_DURATION_MS`) expiration check
- **Authorization Model:** Client-side RBAC (`roleAccess` for `Admin`, `Faculty`, `Student`)
- **Database / Storage:** Browser `localStorage` (`dsams-users`, `dsamsAuth`)

---

## 2. Static Application Security Testing (SAST) Findings

### Finding 1: Client-Side Only Authentication & Authorization
- **Severity:** Critical
- **Vulnerability Type:** Broken Access Control / Client-Side Trust
- **File Path:** `lib/storage.js` (`setAuth`, `validateAuth`, `canAccess`, `roleAccess`)
- **Endpoint:** All protected routes (`/dashboard`, `/students`, `/attendance`, `/settings`, `/audit-logs`)
- **Description:** Authentication state and role permissions are stored and validated solely in `window.localStorage`. There is no server-side session token, JWT signature verification, or backend API enforcement.
- **Exploitation Scenario:** An attacker or unauthorized user can open browser DevTools, modify `localStorage.dsamsAuth` to set `role: "Admin"` and `isLoggedIn: true`, and gain full administrative UI access.
- **Impact:** Complete authentication bypass and vertical privilege escalation.
- **Recommended Fix:** Move authentication and RBAC enforcement to a server-side backend (e.g., Next.js API routes or external REST API) using `HttpOnly`, `Secure`, `SameSite=Strict` cookies or signed JWTs verified on every request.

### Finding 2: Weak Non-Cryptographic Password Hashing (`localHash`)
- **Severity:** Critical
- **Vulnerability Type:** Insecure Cryptography / Weak Password Storage
- **File Path:** `lib/storage.js` (lines 83–91)
- **Endpoint:** User creation & login (`createLocalUser`)
- **Description:** `localHash()` uses a 32-bit DJB2-style bitwise shift loop (`hash = ((hash << 5) + hash) + input.charCodeAt(index)`) with no salt and no key stretching.
- **Exploitation Scenario:** Anyone reading `localStorage.getItem("dsams-users")` can trivially brute-force or find collisions for 32-bit hashes in milliseconds.
- **Impact:** Compromise of user passwords and account takeover.
- **Recommended Fix:** Perform password hashing server-side using `bcrypt`, `scrypt`, or `Argon2id` with a unique per-user salt.

### Finding 3: Sensitive PII & Password Hashes Stored in `localStorage`
- **Severity:** High
- **Vulnerability Type:** Sensitive Data Exposure
- **File Path:** `lib/storage.js` (`writeStorage`, `saveUsers`, `setAuth`)
- **Endpoint:** N/A (Client-side storage)
- **Description:** User records (`email`, `fullName`, `role`, `passwordHash`) are persisted in `localStorage`, which is readable by any JavaScript running on the origin.
- **Exploitation Scenario:** If any XSS vulnerability exists, a script can exfiltrate all user records and active session data.
- **Impact:** Exposure of user PII and credentials.
- **Recommended Fix:** Store user records in a server-side database and never store password hashes or sensitive PII in `localStorage`.

### Finding 4: Missing Security Headers & Static Export Limitations
- **Severity:** High
- **Vulnerability Type:** Security Misconfiguration
- **File Path:** `next.config.js`
- **Endpoint:** All routes
- **Description:** `next.config.js` uses `output: "export"`, which does not emit server-side HTTP security headers (`Content-Security-Policy`, `X-Frame-Options`, `Strict-Transport-Security`, `X-Content-Type-Options`).
- **Exploitation Scenario:** Without CSP and `X-Frame-Options`, the application is more exposed to clickjacking and XSS impact.
- **Impact:** Increased risk of UI redressing and script injection.
- **Recommended Fix:** Configure security headers at the hosting/CDN layer (e.g., `vercel.json` `headers` configuration) or deploy with a Next.js server.

### Finding 5: Vulnerable / Outdated `xlsx` Dependency (`^0.18.5`)
- **Severity:** Medium
- **Vulnerability Type:** Vulnerable and Outdated Components
- **File Path:** `package.json`
- **Endpoint:** Reports & Excel export (`lib/reportUtils.js`)
- **Description:** `xlsx` `0.18.5` has known prototype pollution and ReDoS advisories.
- **Exploitation Scenario:** Processing untrusted `.xlsx` files could trigger prototype pollution or denial of service.
- **Impact:** Client-side DoS or prototype manipulation.
- **Recommended Fix:** Upgrade `xlsx` from SheetJS CDN or migrate to a maintained alternative such as `exceljs`.
