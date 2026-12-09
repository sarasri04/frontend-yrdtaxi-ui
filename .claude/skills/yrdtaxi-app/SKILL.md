---
name: yrdtaxi-app
description: Reference for the YRD TAXI React frontend — how to run it, how login/roles work, every page per role (Admin, Driver, Customer), backend endpoints, known working/broken features, and the QA checklist. Use when working on, testing, or debugging any part of this app.
---

# YRD TAXI — Frontend (React)

Taxi booking web app (also packaged for Android via Capacitor) used by three roles:
**Customer** (book & pay for rides), **Driver** (accept and run trips), **Admin** (manage bookings, drivers, pricing, coupons, revenue).

> Status in this file is based on reading the code, a successful production build, and
> `src/auth.test.js` passing (11/11) on 2026-12-01. The backend (`http://localhost:8081`) was
> **not running**, so no end-to-end flow (login, booking, payment) has been tested in a browser yet.
> Items marked *(unverified)* depend on the backend.
>
> **Latest change (2026-12-03, phase 2):** UI rebuilt for all roles + admin business features
> (bookings with driver+car assignment and WhatsApp confirmation, Drivers & Cars availability,
> Payments & Billing, Customers) — see §4 Admin and QA §D. Frontend build OK (only old warnings in
> `BookingSection.js`/`Home.js`), 15/15 frontend tests, backend 45/45
> (`AuthControllerTest, JwtAuthInterceptorTest, DriverTripFlowTest, AdminServiceTest`).
> Pages were screenshot-checked at 1366 px and 390 px, light + dark, **with mocked API data**
> (Playwright `page.route`) — not yet against the real backend. **Restart the backend** to get
> the new endpoints and columns (`driver.user_id`, `driver.license_number`, `vehicle.cab_type`,
> `bookings.vehicle_id`, `bookings.confirmation_sent_at`; `ddl-auto=update` adds them).
>
> **2026-12-04:** UI work pushed to GitHub `main` as commit `efeaf4b` "ui changes", rebased onto
> `0948ed2` "Update YRD TAXI frontend" (that commit changed `App.js`, `Login.js`, `auth.js`,
> `global.css`). Only `App.js` conflicted — kept both sides (see §2). Build + 15 tests OK after merge.
> An ADMIN login now exists in the local DB (users id 3, added 2026-12-03 — see §3 "Admin account").
>
> Phase 1 (2026-12-03): driver pages rebuilt + backend driver fixes (D1–D16, §4 Driver).
>
> Earlier (2026-12-01): login & route security fixes — see §3. Added
> `@react-google-maps/api` to `package.json` (only used by the unused `BookingForm`/`RouteMap`).

---

## 1. Run it

| Item | Value |
|---|---|
| Start | `npm start` → http://localhost:3000 (use `PORT=3001` if 3000 is busy) |
| Build | `npm run build` (output in `build/`, used by Capacitor) |
| Tests | `npx react-scripts test --watchAll=false` (auth tests: `src/auth.test.js`) |
| API URL | `REACT_APP_API_URL` env var (read by `src/services/auth.js`; defaults to `http://localhost:8081`) |
| Node | 20 works for the web app; **Node ≥ 22 required** by `@capacitor/cli` for Android builds |
| Backend | Spring Boot API expected at `API_BASE` (default **http://localhost:8081**); all used pages now go through `API_BASE` |
| Payments | Razorpay checkout script loaded at runtime in `PaymentPage.js`; key comes from backend |
| Git | Two repos: this one and `../yrdtaxi-backend` (both push to `main` on GitHub). **Run `git pull --rebase origin main` before pushing** — another machine also pushes to `main`, and a missed pull caused a rebase conflict on 2026-12-04. |
| DB | PostgreSQL 17, DB `yrdTaxi`, user `postgres` (password in backend `application.properties`). psql: `"C:/Program Files/PostgreSQL/17/bin/psql" -h localhost -U postgres -d yrdTaxi` |

Build compiles with **no warnings** (dead code in `BookingSection.js`/`Home.js` removed 2026-12-08).

---

## 2. Code map

```
src/
  index.js            setupAuthInterceptors() → ThemeProvider → App
  App.js              BrowserRouter → div.app-shell (full-height flex column, global.css) → Header,
                      <main class="app-content app-main">routes</main>, Footer; imports global.css + ui.css
                      (app-content = flex:1 so the footer stays at the bottom; app-main = ui.css base styles)
  routes.js           ALL routes, wrapped in ProtectedRoute by role (see §3);
                      /admin/drivers → /admin/fleet, /admin/revenue → /admin/dashboard (redirects)
  auth.test.js        tests for route guards + auth interceptors
  context/ThemeContext.js   light/dark theme (localStorage "theme", adds body.dark)
  styles/ui.css       SHARED UI KIT — use these classes for new pages: .page/.page-narrow/.page-head,
                      .panel/.panel-head, .btn (+ -primary/-secondary/-success/-danger/-outline/
                      -whatsapp/-sm/-block), .btn-row, .form-grid/.field/.field-check, .toolbar,
                      .table-wrap + .data-table (.num, .nowrap), .stat-grid/.stat, .pill-*,
                      .notice-ok/-error/-info, .empty/.empty-state, .admin-shell, .detail-list,
                      .app-modal*, .progress-steps, .star-picker. Dark mode via body.dark vars.
                      ⚠ Bootstrap 5 CSS is loaded from CDN in public/index.html: don't reuse
                      Bootstrap class names with different meaning (".modal" is display:none there —
                      that's why the dialog classes are "app-modal").
  components/
    ProtectedRoute.js login + role guard for routes
    Header.js         top nav per role (LINKS table), desktop actions, hamburger only ≤960px
    admin/AdminLayout.js  admin side nav + page title/subtitle/actions — wrap every admin page
    admin/BookingPanel.js booking dialog: details, assign driver+car, WhatsApp confirmation,
                      record payment, invoice PDF, cancel
    ui/Modal.js, ui/StatusPill.js   dialog (Esc/backdrop closes) and status badge
    BookingSection.js main booking form on Home (estimate → create booking → /payment)
    HeroSection, Features, Tariffs, RoutesSection, Footer   home page sections
    (unused components/services/utils, unused CSS and npm packages deleted 2026-12-09 —
     every file under src/ is now imported somewhere; keep it that way)
  pages/              one file per route (see §4)
  services/           auth.js (session, API_BASE, auth header + 401 interceptors — USE THIS
                      for any auth logic); api.js (apiGet/apiPost/apiPut/apiDelete with readable
                      errors, downloadInvoicePdf with token); adminApi.js (all admin calls);
                      bookingApi.js; driverApi.js (all driver calls, uses API_BASE + axios)
  data/               locations.js (static location list)
  utils/              distance / fare helpers; driverTrip.js (driver status labels, active-trip
                      check, driverShare = fare − tolls); booking.js (formatMoney/formatDateTime,
                      STATUS_INFO labels+colours, isPaid, carLabel, whatsappLink,
                      buildConfirmationMessage = the WhatsApp text sent to customers)
```

### localStorage keys
| Key | Set by | Read by |
|---|---|---|
| `token` | Login (`saveSession`) | `auth.js` interceptors (Bearer header), expiry check |
| `role` | Login (`saveSession`) | `isLoggedIn`, ProtectedRoute, Header |
| `user` | Login (`saveSession`) — full login response | ProfilePage (`getUser`) |

All three are removed together by `clearSession()` (logout, 401, expired JWT).
| `latestYrdBooking`, `yrdBookings` | BookingSection, PaymentPage | PaymentPage, InvoicePage |
| `bookingData` | RoutesSection | BookingSection (prefill) |
| `theme` | ThemeContext | ThemeContext |

---

## 3. Login & authentication (most important)

### How it works
- All auth logic lives in **`src/services/auth.js`**: `API_BASE` (`REACT_APP_API_URL` or `http://localhost:8081`), `saveSession / clearSession / isLoggedIn / getRole / getUser`, `homeForRole`, `getErrorMessage`, and `setupAuthInterceptors()` (called once in `index.js`).
- **Interceptors:** every `axios` and `fetch` request whose URL starts with `API_BASE` gets `Authorization: Bearer <token>` (other hosts such as Razorpay never get the token). A `401` from the API (except `/api/auth/*`) clears the session and redirects to `/login?expired=1`. Expired JWTs (`exp` claim) are logged out on the next check.
- **Route guards:** `src/components/ProtectedRoute.js`. Not logged in → `/login` (then back to the requested page after login). Wrong role → that role's home.

| Area | Who can open it |
|---|---|
| `/`, `/about`, `/contact`, `/calculate`, `/payment`, `/payment-success`, `/login`, `/register` | everyone (guest booking + payment stays open) |
| `/profile` | any logged-in user |
| `/booking-history`, `/invoice`, `/rating` | CUSTOMER, ADMIN |
| `/driver/*` | DRIVER |
| `/admin/*` | ADMIN |

Login flow: `/login` → `POST /api/auth/login` `{ email (= email or mobile), password }` → expects `{ role, token?, name?, email?, ... }` → `saveSession` → redirect (`ADMIN` → `/admin/dashboard`, `DRIVER` → `/driver/dashboard`, else `/`). Already-logged-in users visiting `/login` are redirected home.

Register (2026-12-09): `POST /api/auth/register/send-otp {phone}` → 6-digit code by SMS, then `POST /api/auth/register { name, phone, otp, password, role, email? }`. **Mobile required + OTP-verified, email optional.** Role CUSTOMER or DRIVER only (UI and server); password ≥ 6. Login accepts **mobile or email** in the `email` field.

Tests: `src/auth.test.js` (guards, token header, 401 handling) — `npx react-scripts test --watchAll=false src/auth.test.js`.

### Login issues — status
| # | Severity | Problem | Status |
|---|---|---|---|
| L1 | 🔴 Critical | Anyone could register as ADMIN | ✅ Fixed in UI **and backend** (`/api/auth/register` returns 403 for ADMIN, 400 for unknown roles). |
| L2 | 🔴 Critical | No route protection | ✅ Fixed (`ProtectedRoute`) **and backend** role checks — editing `role` in localStorage only shows empty admin pages; the API returns 401/403. |
| L3 | 🔴 Critical | Token never sent / fake token | ✅ Fixed — frontend sends the token; backend issues and verifies real JWTs. Invoice PDF stays public because `window.open` can't send headers. |
| L4 | 🟠 High | Driver types Driver ID manually (can view other drivers) | ✅ Fixed 2026-12-03 — `GET /api/drivers/me` + backend ownership checks (see D1) |
| L5 | 🟠 High | Bookings looked up by phone only; customers could see other people's bookings/invoices | ✅ Fixed 2026-12-08 — every customer view is by **account email**: `/customer/phone/*` is ADMIN-only (403), JSON invoice / cancel / rating check ownership (`AuthUser.canAccessBooking`), a logged-in customer's new booking is forced to their account email (backend + read-only field in BookingSection). Invoice page no longer shows other people's bookings cached in browser localStorage (`yrdBookings`), and logout clears that cache. |
| L6 | 🟠 High | Profile always blank | ✅ Fixed — reads `user` from login (shows name, mobile/phone, email, role if backend returns them) |
| L7 | 🟡 Medium | No 401 / expiry handling | ✅ Fixed |
| L8 | 🟡 Medium | Logout left `user` behind | ✅ Fixed |
| L9 | 🟡 Medium | Guests treated as CUSTOMER in header | ✅ Fixed |
| L10 | 🟡 Medium | No Login/Register in desktop nav; sidebar showed everything | ✅ Fixed — links depend on login state & role; Driver Profile now → `/profile` |
| L11 | 🟡 Medium | `[object Object]` errors | ✅ Fixed — inline error message |
| L12 | 🟢 Low | No loading state / no Register link | ✅ Fixed (forgot-password and show-password still not built) |
| L13 | 🟢 Low | No phone on register; accounts not linked to bookings | ✅ Fixed 2026-12-09 — see "Customer profiles (mobile)" below |

### Backend auth (`../yrdtaxi-backend`, Spring Boot 4, Java 17, port 8081, PostgreSQL `yrdtaxi`)
- Code: `controller/AuthController.java`, `config/PasswordConfig.java` (BCrypt `PasswordEncoder` bean via `spring-security-crypto` only — **no** Spring Security filter chain, endpoints are not locked).
- **Register:** name/email required, password ≥ 6, role `CUSTOMER` (default) or `DRIVER` only; `ADMIN` → 403. Password stored as **BCrypt hash**.
- **Login:** unknown email and wrong password both return **401 "Invalid email or password"**. Old plain-text passwords still work and are **re-hashed on first successful login**.
- **Admin account:** no default admin in code (register can't create one). Local DB has one ADMIN (users id 3, added 2026-12-03 at the owner's request; email/password known to the owner — **never write passwords in this file**, it is pushed to GitHub). To add another admin, either register then `UPDATE users SET role = 'ADMIN' WHERE email = '...';`, or insert directly with a **BCrypt hash** (never plain text), e.g. generate it with the backend's own library:
  `java -cp ~/.m2/repository/org/springframework/security/spring-security-crypto/7.0.3/spring-security-crypto-7.0.3.jar Hash.java <password>` where `Hash.java` prints `org.springframework.security.crypto.bcrypt.BCrypt.hashpw(args[0], BCrypt.gensalt(10))`, then
  `INSERT INTO users (name, email, password, role) VALUES ('Admin', '<email>', '<$2a$10$… hash>', 'ADMIN');` and verify with `POST /api/auth/login` → `"role":"ADMIN"`.
- **JWT:** login returns a signed HS256 JWT (`security/JwtService.java`; claims `sub`=email, `uid`, `name`, `role`; 24 h). Secret from env **`JWT_SECRET`** (32+ chars) — if unset a random key is used and everyone is logged out on restart. Expiry: `JWT_EXPIRATION_MS`.
- **Role checks:** `security/JwtAuthInterceptor.java` (registered in `config/AuthWebConfig.java` for `/api/**`) enforces **`security/AccessRules.java`** — one table: PUBLIC (auth, guest booking create, payment create-order/verify/bank-transfer, bank-details GET, coupon apply, routes GET, ratings/driver location GET, invoice PDF), CUSTOMER+ADMIN (`/bookings/customer/**`, cancel, invoice JSON, POST ratings), DRIVER+ADMIN (driver bookings/earnings/online/location, booking accept/reached/verify-otp/start/complete). **Anything not listed is ADMIN-only** — add a rule when adding a non-admin endpoint. 401 = not logged in / bad token; 403 = wrong role. Not Spring Security (that was removed in commit `dfe210f`); OPTIONS preflight passes through.
- Controllers can read the caller with `AuthUser.from(request)`. Used by `GET /api/bookings/customer/email/{email}` — customers may only query their own email (admins any).
- **Driver ownership (2026-12-03):** `Driver.userId` (column `user_id`, unique, hidden from JSON) links a driver record to a `users` row. `DriverService.getOwnedDriver/checkOwner` and `BookingService.getDriverTrip` make a DRIVER caller only touch their own record and trips assigned to them (ADMIN may use any) → 403 otherwise.
- **Jackson 3 (Spring Boot 4) gotcha (fixed 2026-12-09):** never put `@AllArgsConstructor` (or another all-fields constructor) on an entity/DTO that is read from request JSON. Jackson 3 then builds it through that constructor and passes `null` for every missing field, so primitive `double`/`int` fields fail with "Cannot map null into type double". `Booking` had it and booking creation failed; guarded by `BookingJsonTest`.
- **Customer profiles (mobile), 2026-12-09:** one `users` row (role CUSTOMER) per mobile; `users.phone` = 10 digits, unique (`util/PhoneNumbers.normalize`, same rule in frontend `utils/phone.js`).
  - Guest's first booking → `CustomerProfileService.attachCustomer` creates a profile **without password** (can't log in). Later bookings with the same mobile reuse it; an email that belongs to another profile/mobile → 409. A booking never sets a mobile on an account that has a password (only OTP does). Driver/admin mobiles/emails are never used as customer profiles.
  - `bookings.customer_user_id` (`@JsonIgnore`, server-set) links a booking to its profile. Logged-in customer: booking is theirs, email forced to account email.
  - Register with a mobile that has a guest profile → **takes it over** (name/email/password replaced by the verified owner's) instead of a duplicate; mobile with a password → 409 "log in".
  - `GET /api/customers/lookup?phone=` (PUBLIC) → `{found, name, maskedEmail}` (falls back to the latest old booking). Booking form autofills name, shows the email masked + "Use a different email"; it then sends a blank email and the server uses the one on file.
  - Ownership = `AuthUser.canAccessBooking(booking)`: profile id, account email (`ownsEmail`) or the JWT `phone` claim (only verified mobiles). `GET /api/bookings/mine` (My Bookings, Invoices) uses the same rule.
  - OTP: `OtpService` makes and checks the code (in memory, lost on restart; 5 min, 5 tries, 30 s resend). **SMS via MSG91** (`OtpSmsSender`, 2026-12-10): `POST https://control.msg91.com/api/v5/otp?template_id=…&mobile=91XXXXXXXXXX&otp=…`, header `authkey`; MSG91 answers HTTP 200 even on errors, so only `"type":"success"` counts. Failure → 502 "We couldn't send the SMS…" and the code is discarded (retry allowed at once). Env vars **`MSG91_AUTH_KEY`**, **`MSG91_OTP_TEMPLATE_ID`** (DLT-approved OTP template containing `
  - Rate limits (`security/RateLimiter`, in memory, 429 "Too many requests. Please try again in N minutes."): lookup 10/min + 60/hour per client address; send-otp 10/hour per address (every attempt counts) + 5/hour and 10/day per mobile. Client address = `getRemoteAddr()` (X-Forwarded-For is ignored because it can be faked) — behind a proxy/load balancer set `server.forward-headers-strategy` or every customer shares one limit. Counters reset on restart and aren't shared across instances.
  - Old email-only accounts (2026-12-10): Profile page "Add your mobile number" (My Bookings links to it) → `POST /api/account/phone/send-otp {phone}` then `PUT /api/account/phone {phone, otp}` (`AccountController` → `AccountService`, CUSTOMER, same rate limits as registration). Also **change** (2026-12-10): Profile "Change" → needs `currentPassword` (403 if wrong, checked before any SMS) + code to the new number; same number → 400; limit 10/hour per account on both calls (`ACCOUNT_PHONE_PER_USER_HOUR`, caps password guessing). On change, old bookings found only through the old number (no profile link) are linked to the account first. Other devices keep the old phone claim in their token until it expires (24 h). Another real account's mobile → 409. If a guest profile has that mobile, its bookings move to the account and the guest profile is deleted. Returns account + **new token** (carries the phone claim) → frontend `saveSession`.
  - Not built: backfilling profiles for old guest bookings (they are still found by mobile).
- **Errors:** `exception/ApiException` (+ `ApiExceptionHandler`) returns `{ "message": "..." }` with 400/403/404/409. Only used by the driver/booking code so far; other `RuntimeException`s still give Spring's default 500.
- ⚠ Still open: WebSocket `/ws` is not authenticated; CORS allows only `http://localhost:3000`. Ownership rule for customers = `AuthUser.canAccessBooking(booking.customerEmail)` (admins always true) — use it for any new per-booking customer endpoint.
- **Invoice PDF (fixed 2026-12-03):** `GET /api/bookings/{id}/invoice/pdf` is CUSTOMER+ADMIN; a customer only gets bookings whose `customerEmail` equals their login email (else 403). Frontend downloads it with the token via `downloadInvoicePdf()` in `services/api.js` (never `window.open`). Guests are asked to log in.
- **Admin endpoints (2026-12-03):** `GET /api/admin/summary | fleet | customers` (`AdminController` → `AdminService`), `PUT /api/bookings/{id}/assign {driverId, vehicleId}`, `PUT /api/bookings/{id}/confirmation-sent`, `GET /api/payments` (all), drivers `POST/PUT/DELETE /api/drivers` `{name, phone, licenseNumber, accountEmail}`, vehicles `POST/PUT/DELETE /api/vehicles`. All ADMIN-only by default (`/api/admin/**` is listed explicitly).
- ⚠ Backend config issues found 2026-12-01 (pre-existing, **not changed**): `application.properties` points to DB `yrdtaxi` but the real DB is **`yrdTaxi`** (startup fails); `WHATSAPP_*` env vars are required or startup fails. Verified run: `mvnw.cmd spring-boot:run "-Dspring-boot.run.arguments=--spring.datasource.url=jdbc:postgresql://localhost:5432/yrdTaxi"` with `WHATSAPP_PHONE_NUMBER_ID/ACCESS_TOKEN/ADMIN_NUMBER/WEBHOOK_VERIFY_TOKEN` set.
- Tests (no DB needed): `mvnw.cmd -q "-Dtest=AuthControllerTest,JwtAuthInterceptorTest,DriverTripFlowTest,AdminServiceTest" test` — 45 tests, all pass (reports in `target/surefire-reports/*.txt`).

---

## 4. Pages by role

### Public / Customer
| Route | Page | Backend | Status |
|---|---|---|---|
| `/` | Home: Hero, **BookingSection**, Features, Tariffs, Routes | `POST /api/bookings` | ✅ renders; booking *(unverified)* |
| `/about`, `/contact` | static | — | ✅ |
| `/calculate` | CalculatePage (fare + coupon + confirm) | `GET /api/coupons/apply`, `POST /api/bookings` | ⚠ needs `location.state`; nothing in the app navigates here → orphan page |
| `/payment` | PaymentPage (Razorpay + bank transfer) | `/api/bank-details`, `/api/payments/create-order`, `/verify`, `/bank-transfer` | *(unverified)* |
| `/payment-success` | PaymentSuccessPage — success / "submitted for verification" (bank transfer), invoice PDF if logged in, else "Log in to track" | invoice PDF | *(unverified)* |
| `/booking-history` 🔒 "My Bookings" | loads bookings for the **login email** automatically (15 s refresh); "Upcoming & active" + "Past" trip cards with progress steps (Booked → Driver → At pickup → On trip → Completed → Paid), assigned car, driver call/WhatsApp, ride OTP, Pay, invoice PDF, rate, cancel (REQUESTED/DRIVER_ASSIGNED/ACCEPTED, unpaid only); phone search removed (bookings with another email/guest → call support) | `/api/bookings/customer/email/{email}`, `/cancel`, `/invoice/pdf` | *(unverified)* |
| `/invoice` 🔒 | InvoicePage (print/PDF) | ADMIN: `GET /api/bookings`; CUSTOMER: `GET /api/bookings/customer/email/{account email}`; merged with localStorage | *(unverified)*; only bookings made with the **same email as the account** show from the server. Fixed crash when a booking has a driver object (2026-12-03) |
| `/rating` 🔒 | RatingPage — star picker + review; empty state links to My Bookings | `POST /api/ratings` | *(unverified)* |
| `/profile` 🔒 | ProfilePage — avatar, name, role, email, mobile; link to My Bookings / dashboard | — | ✅ (fields depend on backend login response) |
| `*` | 404 "Page not found" with Home button | — | ✅ |

🔒 = login required (see access table in §3).
| `/login`, `/register` | see §3 | `/api/auth/*` | *(unverified)* |

**Booking flow:** Home form → "Get Estimation" (client-side fare: ₹/km per cab type, `BASE_KM = 110` in `BookingSection.js`) → summary → **Pay Now** → `POST /api/bookings` (backend returns id, totalFare, driver) → saved to localStorage → `/payment` → Razorpay or bank transfer → `/payment-success`.

Booking statuses: `REQUESTED → DRIVER_ASSIGNED → ACCEPTED → DRIVER_REACHED → (OTP verified) → STARTED → COMPLETED → PAID`, or `CANCELLED`.

**Payment vs status (since 2026-12-03):** payment sets `paid = true` and changes status to `PAID` **only if the ride is already `COMPLETED`** (`PaymentService.markPaid`). A prepaid trip keeps its trip status; when the driver completes it, `completeRide` sets `PAID` directly. Use the **`paid` flag** (not `status === "PAID"`) to ask "is it paid?" — revenue (`getTotalRevenue`), customer progress 💳 step, and cancel all do. Paid bookings cannot be cancelled by the customer (409; button hidden).

**Driver trip rules (backend, `BookingService.getDriverTrip`):** each action needs the right status, else **409** "Not allowed: trip #N is X":
`driver-accept`/`driver-reject` ← DRIVER_ASSIGNED · `driver-reached` ← ACCEPTED · `verify-otp` ← DRIVER_REACHED (wrong OTP → 400) · `start` ← DRIVER_REACHED + OTP verified · `complete` ← STARTED.

**Driver earnings rule:** earning per trip = `totalFare − tollFees` (= base fare + driver bata). No GST is charged anywhere today; if GST is added later, exclude it too. Counted trips = status `COMPLETED`, or `PAID` with an `endTime` (old prepaid trips wrongly marked PAID are excluded). "Today" = ride `endTime` on today's server date.

### Driver
| Route | Page | Status |
|---|---|---|
| `/driver/dashboard` | Loads the logged-in driver via `GET /api/drivers/me` (no ID typing). Top card: name, Online/Offline toggle (real state), today / total earnings, trips, km. **Active trips** (DRIVER_ASSIGNED…STARTED) then **Recent trips** (last 20, newest first). Per trip: pickup time, return date, customer, route, fare, your earning, paid / collect cash, step buttons, call/WhatsApp. Auto-refresh every 15 s; inline success/error messages; confirm on Reject/Complete. | ✅ code done 2026-12-03 *(browser test pending)* |
| `/driver/earnings` | Same summary + table of completed trips (date, route, km, fare, tolls, your earning) | ✅ code done *(browser test pending)* |
| `/profile` | "Driver Profile" header link now points here (shows login user details) | ✅ |

Driver API (all DRIVER+ADMIN, ownership-checked): `GET /api/drivers/me` (creates the driver record on first call for a DRIVER user; 404 for others) · `GET /api/drivers/{id}/bookings` (newest first) · `GET /api/drivers/{id}/completed-trips` · `GET /api/drivers/{id}/earnings` → `{ totalEarnings, todayEarnings, completedTrips, todayTrips, totalKm }` (**was a plain number before**) · `PUT /api/drivers/{id}/online` · `PUT /api/drivers/{id}/offline`.

**Data notes (run in SQL yourself, not done automatically):**
- Drivers created earlier by admin/SQL have no `user_id`, so the driver's login gets a **new empty** driver record on first `/me`. To keep the old record and its trips, link it **before** that driver logs in (or delete the new empty one first):
  `UPDATE driver SET user_id = (SELECT id FROM users WHERE email = 'driver@example.com') WHERE id = <old driver id>;`
  (table may be `driver` or `drivers` — check with `\dt`.)
- Old prepaid trips stuck in `PAID` that never ran (`end_time IS NULL`) — put them back so a driver can run them:
  `UPDATE bookings SET status = CASE WHEN driver_id IS NULL THEN 'REQUESTED' ELSE 'DRIVER_ASSIGNED' END WHERE status = 'PAID' AND end_time IS NULL;`

#### Driver issues — review 2026-12-03 (code read of `DriverDashboard.js`, `DriverEarnings.js`, backend `DriverController/DriverService/BookingService/PaymentService`)
Backend endpoints used: `GET /api/drivers/{id}/bookings`, `GET /api/drivers/{id}/earnings`, `PUT /api/drivers/{id}/online`, `PUT /api/drivers/{id}/offline`, `PUT /api/bookings/{id}/driver-accept|driver-reject|driver-reached|verify-otp?otp=|start|complete`.

| # | Severity | Problem | Where | Status |
|---|---|---|---|---|
| D1 | 🔴 Critical | **Driver login isn't linked to a Driver record.** Login returns `users.id`, but trips use `drivers.id`; `Driver` has no `user`/`email` field. Driver must type an ID they don't know, can type any other driver's ID, and a newly registered DRIVER has no `drivers` row at all (nothing creates one — Admin Drivers page is local-only). (= L4) | backend `Driver.java`, `AuthController`; both driver pages | ✅ Fixed — `Driver.userId` link, `GET /api/drivers/me` (auto-creates record), ownership checks on all driver endpoints |
| D2 | 🔴 Critical | **"Go Offline" never works.** Frontend always calls `PUT /drivers/{id}/online?status=<bool>`; backend ignores `status` and always sets online=true. Offline endpoint is `/offline`. | `DriverDashboard.js:114` | ✅ Fixed — calls `/online` or `/offline` |
| D3 | 🔴 Critical | **Paying upfront overwrites trip status with `PAID`.** Customer pays right after booking → Razorpay verify / bank-transfer approval set `status = "PAID"` (no status check) → driver's trip jumps from DRIVER_ASSIGNED to PAID → no Accept/Reached/OTP/Start/Complete buttons; trip can never be run. Payment should only set `paid = true`. | backend `PaymentService.java:~366, ~518` (`:115` path requires COMPLETED, ok) | ✅ Fixed — `PaymentService.markPaid` (see "Payment vs status") |
| D4 | 🟠 High | **Earnings wrong.** Backend sums only status `COMPLETED` (a completed-then-paid trip drops out) and **all time**; UI labels it "Today's Earnings". Frontend counts `COMPLETED`+`PAID` as completed, so with D3 unstarted prepaid trips are counted as completed trips and their km added to Total KM. Decided: earnings = fare without tolls (and without GST if ever added). | `DriverService.getDriverEarnings`, `DriverDashboard.js:102,163`, `DriverEarnings.js:22` | ✅ Fixed — summary object with today / total; fare − tolls |
| D5 | 🟠 High | Online state not loaded — button always starts as "Go Online" even if the driver is already online in DB. | `DriverDashboard.js:9` | ✅ Fixed — state from `/me` and the toggle response |
| D6 | 🟠 High | Go Online/Offline button is **inside every trip card** (repeated N times; hidden when driver has 0 trips, so a new driver can never go online → never gets auto-assigned). | `DriverDashboard.js:272` | ✅ Fixed — one toggle in the top card |
| D7 | 🟠 High | No status guards in backend: accept/reached/verify-otp/start can be called in any order on any booking (e.g. accept a CANCELLED trip, reach before accept); no check that the booking belongs to the calling driver. | `BookingService.driverAcceptBooking`, `driverReached`, `verifyRideOtp`, `startRide` | ✅ Fixed — `getDriverTrip` status + owner checks (409 / 403); complete now needs STARTED |
| D8 | 🟠 High | Accept / Reject / Reached / Complete ignore errors — no `res.ok` check, no try/catch, no feedback; failure looks like success. Errors that are shown use `res.text()` → Spring's raw JSON error blob (backend has no `@ExceptionHandler`, RuntimeException → 500). | `DriverDashboard.js:36-99` | ✅ Fixed — `driverApi.js` + `ApiException` `{message}`; inline messages |
| D9 | 🟠 High | No auto-refresh — newly assigned trips/customer cancellations don't appear until "Load Driver Trips" is clicked again. | `DriverDashboard.js` | ✅ Fixed — refresh every 15 s and after each action |
| D10 | 🟡 Medium | All trips shown in one list, unsorted, including CANCELLED/COMPLETED/PAID — with Call/WhatsApp buttons still on cancelled/finished trips. Should split Active vs History, newest first. | `DriverDashboard.js:169` | ✅ Fixed |
| D11 | 🟡 Medium | "Completed Trips" and "Total KM" summary printed inside every trip card instead of once at top. | `DriverDashboard.js:183-184` | ✅ Fixed |
| D12 | 🟡 Medium | Earnings page: no try/catch / `res.ok` check → blank/unchanged on bad ID or backend down; no trip list or date breakdown. | `DriverEarnings.js:9` | ✅ Fixed |
| D13 | 🟡 Medium | Reject has no confirmation; one mis-tap unassigns the trip. | `DriverDashboard.js:213` | ✅ Fixed |
| D14 | 🟢 Low | Missing fields on card: pickup date/time, return date, payment (paid / to collect). Driver can't tell when the trip is or whether to collect cash. | `DriverDashboard.js:170` | ✅ Fixed |
| D15 | 🟢 Low | WhatsApp link always prefixes `91` (breaks if phone saved as `+91…`/`91…`); call/WhatsApp shown even if phone empty. | `DriverDashboard.js:194` | ✅ Fixed |
| D16 | 🟢 Low | OTP input is free text (should be 4-digit numeric); earnings not formatted (`₹1234.5`). Header label "DriverDashboard" (no space). | `DriverDashboard.js:233`, `Header.js:130` | ✅ Fixed |
| D17 | 🟢 Low | Drivers see the Home booking form (can book rides as a driver). | `Home` / `Header.js` | ❌ Open — decide if intended |

### Admin
| Route | Page | Status |
|---|---|---|
All admin pages use `AdminLayout` (side nav: Dashboard, Bookings, Drivers & Cars, Payments & Billing, Customers, Invoices, Route Pricing, Coupons) and show a red message instead of crashing when the API fails. Rebuilt 2026-12-03; screenshot-checked with mock data, *(unverified against real backend)*.

| Route | Page | Backend |
|---|---|---|
| `/admin/dashboard` | Tiles in 3 groups — **Bookings** (need a driver, not confirmed, active, booked today, completed today, cancelled), **Fleet** (drivers / cars available), **Money** (collected today / month / all time, to collect, bank transfers to verify); each tile links to the filtered list. "Needs your attention" table with one action per booking. 30 s refresh. | `GET /api/admin/summary`, `GET /api/bookings` |
| `/admin/bookings` | Filter `?view=all\|needs-driver\|unconfirmed\|active\|completed\|unpaid\|cancelled`, search `?q=` (id, name, phone, place, driver, car no.), `?open=<id>` opens the **booking panel**. Row button: Assign / Confirm / Open. 30 s refresh. | `GET /api/bookings`, `GET /api/admin/fleet` |
| booking panel | Details + fare breakdown + OTP; **Assign driver & car** (only AVAILABLE drivers, only AVAILABLE cars of the booked type unless "Show all car types"); **WhatsApp confirmation** (editable prefilled text → opens `wa.me/91…` → marks `confirmationSentAt`), copy text, call; **Record payment** (Cash/UPI/Bank) when COMPLETED & unpaid; Invoice PDF; Cancel. | `PUT /bookings/{id}/assign`, `/confirmation-sent`, `POST /api/payments`, `PUT /bookings/{id}/cancel` |
| `/admin/fleet` | **Drivers & Cars** tabs (`?tab=cars`). Free counts (cars free per type). Drivers: phone, licence, linked app login, online/last seen, availability (Available / On trip + booking link). Cars: number, type, details, RC/insurance, availability (Available / On trip / In service / Inactive). Add/Edit dialogs, Delete (409 if the driver/car has bookings). | `GET /api/admin/fleet`, `/api/drivers`, `/api/vehicles` CRUD |
| `/admin/payments` | **Payments & Billing**: totals; bank transfers to verify (transaction ID, proof link, Approve/Reject); completed-but-unpaid trips with "Mark paid" (Cash/UPI/Bank); payment history with search, month filter, **Export CSV**, invoice per payment. | `GET /api/payments`, `/payments/pending`, `PUT /payments/{id}/approve\|reject`, `POST /api/payments` |
| `/admin/customers` | Registered users + guest bookers merged (by email, else last 10 phone digits): trips (done/cancelled), paid, to collect, last booking; filters (registered, guest, has unpaid, repeat); Bookings and WhatsApp buttons. | `GET /api/admin/customers` |
| `/admin/routes` | Add / delete fixed-route prices, search. | `/api/routes` |
| `/admin/coupons` | Add / edit / delete coupons (code upper-cased, % must be 1–100), active pill. | `/api/coupons` |
| `/admin/drivers`, `/admin/revenue` | Redirect to `/admin/fleet` and `/admin/dashboard` (old pages deleted: `AdminDrivers.js` had fake local data, `AdminRevenue.js` duplicated the dashboard). | — |

**Business rules (backend `AdminService`):**
- Driver/car **busy** = on a booking with status DRIVER_ASSIGNED, ACCEPTED, DRIVER_REACHED or STARTED. A car is assignable only when `vehicleStatus = ACTIVE` and not busy.
- **Assign** needs both driver and car; booking must be REQUESTED / DRIVER_ASSIGNED / ACCEPTED (409 otherwise); driver/car busy on another booking → 409. Changing the driver sets status back to DRIVER_ASSIGNED (new driver must accept). Changing driver or car clears `confirmationSentAt` (send the confirmation again).
- Driver form: name required, phone 10–12 digits; `accountEmail` (optional) must be an existing, not-yet-linked **DRIVER** user — this is how a driver record is linked to a login (replaces the SQL in §4 Driver).
- Car form: number upper-cased without spaces and unique; cab type SWIFT / DZIRE / SUV / ERTIGA; status ACTIVE / SERVICE / INACTIVE.
- Customers "to collect" = completed trips not paid; "paid" = sum of `paid` bookings.
- Confirmation text (`buildConfirmationMessage`): booking id, name, pickup/drop, pickup time, trip type, car, driver + phone, ride OTP, fare + paid status, link to My Bookings, help phone.

---

## 5. Other known issues

- **API URL:** all used pages now use `API_BASE` (fixed 2026-12-03). `localhost` remains only as the default in `auth.js`. Set `REACT_APP_API_URL` in `.env` for Android/production.
- ~~Header "Download App" 404 links~~ — removed from the header 2026-12-03 (no APK published yet).
- Footer "Tariff" pointed at missing `/tariff` → now `/#tariff`; Login/Register links hidden when logged in.
- Live driver tracking and Google Maps were never wired in; the unused code and packages (stomp/sockjs, @react-google-maps/api) were deleted 2026-12-09 — build them fresh if needed.
- Header brand text has a stray quote: `TrustedRide"` (`Header.js:94`).
- `npm audit`: 71 vulnerabilities (5 critical), mostly via `react-scripts`.

---

## 6. QA checklist

Start backend on 8081 and frontend with `npm start` first. Tick each item after testing in browser (desktop **and** mobile width).

### A. Login / Register / Logout
- [ ] Register a CUSTOMER → success alert → redirected to `/login`
- [ ] Register a DRIVER → success
- [ ] Register with an existing email → clear error message (not `[object Object]`)
- [ ] Register as ADMIN from public page is **blocked** (L1) — blocked in UI; also verify backend rejects it via direct API call
- [ ] Login CUSTOMER → lands on `/`, header shows customer links + Logout
- [ ] Login DRIVER → lands on `/driver/dashboard`, header shows driver links
- [ ] Login ADMIN → lands on `/admin/dashboard`, header shows admin links
- [ ] Wrong password → error message, stays on login
- [ ] Unknown email → error message
- [ ] Empty fields / invalid email → browser validation blocks submit
- [ ] Backend down → "Unable to reach server" shown
- [ ] Double-click Login → only one request (L12)
- [ ] Refresh page after login → still logged in, correct menu
- [ ] Logout (desktop button) → token/role/user cleared, redirected to `/login`, menus reset
- [ ] Logout (mobile sidebar) → same
- [ ] Logged-out user opens `/admin/dashboard` directly → should be redirected to login (L2)
- [ ] CUSTOMER opens `/admin/*` or `/driver/*` → should be denied (L2)
- [ ] DRIVER opens `/admin/*` → should be denied
- [ ] Edit `role` in DevTools localStorage → page may open, but API calls return 403 (no data)
- [ ] Call an admin API with curl and no token → 401; with a CUSTOMER token → 403
- [ ] Restart backend without `JWT_SECRET` → users are logged out (expected); with it set → stay logged in
- [ ] API calls carry `Authorization: Bearer <token>` (Network tab) (L3)
- [ ] Expired/invalid token → auto logout (L7) → redirected to `/login?expired=1` with message
- [ ] Logged-out desktop header shows Login/Register links (L10)

### B. Customer
- [ ] Home loads, hero/features/tariffs/routes render; Tariff menu scrolls to section
- [ ] Pickup/drop autocomplete suggests locations
- [ ] One-way: Get Estimation shows correct fare for each cab (SWIFT / DZIRE / SUV / ERTIGA)
- [ ] Round trip: return date required; fare uses round-trip rate
- [ ] Missing name / mobile / date / time → correct validation alert
- [ ] Pay Now → booking created in backend (check `/admin/bookings`), redirected to `/payment` with booking ID and backend fare
- [ ] Razorpay: test-mode payment succeeds → `/payment-success`; booking marked paid
- [ ] Razorpay: close popup / failed payment → clear message, booking stays unpaid
- [ ] Bank transfer option shows bank details and submits
- [ ] Payment success page downloads invoice PDF
- [ ] My Bookings: bookings made with the login email load automatically; progress steps, car, driver, OTP correct; auto-refresh works; another customer's bookings/invoices never appear (also on the Invoices page with a shared browser)
- [ ] Booking History: cancel booking works and status becomes CANCELLED
- [ ] My Bookings: Call / WhatsApp driver on active trips; invoice PDF downloads for a paid booking (and is refused for someone else's booking)
- [ ] Invoice page shows only *this* customer's booking; Print/PDF works
- [ ] Rating page submits rating
- [ ] Profile shows name/email/mobile (L6) — depends on fields backend returns at login
- [ ] Contact & About pages render; phone link dials
- [ ] Dark/light theme toggle works and persists after refresh
- [ ] Unknown URL shows "Page not found" with a Home button

### C. Driver
Restart the backend first (new `driver.user_id` column). Link any existing driver record to its login first (SQL in §4 Driver).
- [ ] New DRIVER registers → logs in → dashboard opens with their name, no ID box, "No active trips" (D1)
- [ ] Existing linked driver sees only their own trips (D1)
- [ ] DRIVER calling another driver's id (`/api/drivers/<other>/bookings` with their token) → 403 (D1)
- [ ] Go Online with zero trips → badge 🟢 Online; reload → still Online (D5, D6)
- [ ] Go Offline → 🔴 Offline; check DB `online = false` (D2)
- [ ] While online, a new customer booking is auto-assigned and appears within ~15 s without reload (D9)
- [ ] Customer pays upfront (Razorpay / approved bank transfer) → trip stays DRIVER_ASSIGNED, card shows "✅ Paid online" (D3)
- [ ] Unpaid trip card shows "💵 Collect ₹X from customer" (D14)
- [ ] DRIVER_ASSIGNED: Accept → ACCEPTED; Reject asks to confirm → trip leaves the list (D13)
- [ ] ACCEPTED: "I've Reached Pickup" → DRIVER_REACHED
- [ ] OTP box takes only 4 digits; wrong OTP → red "Invalid OTP"; right OTP → Start Ride button (D16)
- [ ] Start Ride → STARTED; Complete Ride (confirm) → COMPLETED, or PAID if prepaid
- [ ] Trip moves from Active to Recent trips; today's earnings / trips / km update (D4, D10, D11)
- [ ] Earnings = fare − tolls (e.g. fare ₹2,000 incl. ₹200 tolls → ₹1,800) (D4)
- [ ] Old trip completed and later paid still counts in earnings (D4)
- [ ] Double-click / out-of-order action (e.g. two tabs) → readable 409 message, not a crash (D7, D8)
- [ ] Backend stopped → red error message, page doesn't go blank (D8, D12)
- [ ] Call / WhatsApp buttons only on active trips; WhatsApp opens the correct number for `98765…`, `+91 98765…`, `919876…` (D15)
- [ ] Earnings page: summary + completed-trips table, newest first
- [ ] Driver Profile link opens `/profile`; header shows "Driver Dashboard"
- [ ] Customer's Booking History reflects each driver status change; 💳 step lit when paid; no Cancel button on a paid booking
- [ ] Admin revenue includes prepaid trips that are not finished yet (revenue now = all `paid` bookings)

### D. Admin
Restart the backend first (new columns + `/api/admin/*`).
- [ ] Drivers & Cars: add a driver (name, phone, licence) → appears, survives refresh; bad phone → message
- [ ] Link a driver to a DRIVER login via "Driver app login (email)"; non-driver / unknown / already-linked email → message
- [ ] Add cars of each type; set one "In service" → shows In service and can't be assigned
- [ ] Customer books a ride → Dashboard "Need a driver" = 1 → click → Bookings filtered → Assign
- [ ] Booking panel lists only free drivers and free cars of the booked type; "Show all car types" widens the list
- [ ] Save assignment → status Driver assigned; driver & car show "On trip" in Drivers & Cars; driver sees the trip and "Car to take"
- [ ] Assign the same driver/car to a second booking → 409 message
- [ ] "Send on WhatsApp" opens WhatsApp with the confirmation text to the customer's number; row badge changes to Confirmed; Dashboard "Not confirmed" drops
- [ ] Change the driver → booking needs confirmation again; old driver becomes Available
- [ ] Trip completed unpaid → appears in Payments "Completed trips not yet paid" and Dashboard "To collect"; Mark paid (Cash) → gone, booking Paid
- [ ] Bank transfer from customer → "Bank transfers to verify"; Approve → booking paid; Reject → stays unpaid
- [ ] Payment history: search, month filter, Export CSV opens in Excel; Invoice downloads PDF
- [ ] Customers: registered and guest customers listed once each; counts, paid, to collect correct; Bookings button filters bookings
- [ ] Delete a driver/car with bookings → 409 message; without bookings → deleted
- [ ] Route pricing and coupons: add / edit / delete; coupon applies on customer side
- [ ] Every admin page shows a red message (not blank/crash) when backend is down
- [ ] `/admin/drivers` and `/admin/revenue` redirect

### E. Cross-cutting
- [ ] All pages usable at 360–400 px width (mobile sidebar opens/closes)
- [ ] No console errors on any page
- [ ] API base URL configurable via `.env` (not hard-coded localhost)
- [ ] Android (Capacitor) build runs with Node ≥ 22 and reaches the real backend URL
- [ ] "Download App" links point to real files
- [x] `npm run build` succeeds with no lint warnings (2026-12-08)

---

## 7. Suggested fix order
1. ~~**Auth:** register role, route guards, auth header, 401 handling~~ (done — see §3).
2. ~~**Config:** hard-coded URLs~~ (done for used files) — still add `.env` with `REACT_APP_API_URL` for Android/production.
3. **Identity:** Profile done; driver identity done (L4/D1). Customer bookings by account email (L5) done 2026-12-08.
4. ~~**Driver pages (D1–D16)**~~ (code done 2026-12-03) → **browser-test** with QA §C after restarting the backend; run the data SQL in §4 Driver. D17 (drivers see booking form) still to decide.
5. ~~**Admin business pages** (fleet, assignment, confirmation, billing, customers) + UI for all roles~~ (done 2026-12-03) → **browser-test** with QA §D against the restarted backend.
6. ~~Header login-state links~~ ~~Backend: reject ADMIN on register, hash passwords, JWT + role checks~~ ~~link Driver ↔ User~~ ~~invoice PDF access~~ (done). Backend still: fix DB name `yrdTaxi` + make WhatsApp env vars optional; set `JWT_SECRET`; use `ApiException` in other services (PaymentService still throws RuntimeException → 500).
6b. Ideas not built: automatic WhatsApp sending via the WhatsApp Business API (today the admin presses Send), customer phone on register (L13), live GPS tracking on the map.
7. ~~Cleanup: unused files, stray `{` file, hard-coded driver list, lint warnings~~ (done 2026-12-08/09). Tests: 16/16 incl. `App.test.js` smoke test (TextEncoder polyfill in `setupTests.js` for jspdf).
