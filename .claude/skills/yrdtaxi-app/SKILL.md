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
> **Latest change (2026-12-01):** login & route security fixes — see §3. Added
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
| Backend | Spring Boot API expected at **http://localhost:8081** (hard-coded in every file) |
| Payments | Razorpay checkout script loaded at runtime in `PaymentPage.js`; key comes from backend |

Build currently compiles **with lint warnings only** (unused vars in `BookingSection.js`, `Home.js`; missing hook dep in `BookingHistory.js:38`).

---

## 2. Code map

```
src/
  index.js            setupAuthInterceptors() → ThemeProvider → App
  App.js              BrowserRouter → Header, routes, Footer
  routes.js           ALL routes, wrapped in ProtectedRoute by role (see §3)
  auth.test.js        tests for route guards + auth interceptors
  context/ThemeContext.js   light/dark theme (localStorage "theme")
  components/
    ProtectedRoute.js login + role guard for routes
    Header.js         top nav + mobile sidebar, login-state/role-based links, logout
    BookingSection.js main booking form on Home (estimate → create booking → /payment)
    HeroSection, Features, Tariffs, RoutesSection, Footer   home page sections
    WhatsAppTrackingButton.js  used in BookingHistory
    -- UNUSED (not imported anywhere): BookingForm, RouteMap, LiveDriverMap,
       TrackingComponent, PaymentComponent, RatingComponent, InvoiceComponent,
       Navbar, DriverCard, TripCard, FareEstimate
  pages/              one file per route (see §4)
  services/           auth.js (session, API_BASE, auth header + 401 interceptors — USE THIS
                      for any auth logic); bookingApi.js (used); AuthService, BookingService,
                      DriverService, RouteService, paymentApi, analyticsApi, socketService (all unused)
  data/               locations.js, routesData.js (static location/route lists)
  utils/              distance / fare helpers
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
| `/`, `/about`, `/contact`, `/calculate`, `/payment`, `/payment-success`, `/success`, `/login`, `/register` | everyone (guest booking + payment stays open) |
| `/profile` | any logged-in user |
| `/booking-history`, `/invoice`, `/rating` | CUSTOMER, ADMIN |
| `/driver/*` | DRIVER |
| `/admin/*` | ADMIN |

Login flow: `/login` → `POST /api/auth/login` `{ email, password }` → expects `{ role, token?, name?, email?, ... }` → `saveSession` → redirect (`ADMIN` → `/admin/dashboard`, `DRIVER` → `/driver/dashboard`, else `/`). Already-logged-in users visiting `/login` are redirected home.

Register: `POST /api/auth/register` `{ name, email, password, role }`; role is limited to CUSTOMER or DRIVER in the UI **and** in the request payload; password ≥ 6 chars.

Tests: `src/auth.test.js` (guards, token header, 401 handling) — `npx react-scripts test --watchAll=false src/auth.test.js`.

### Login issues — status
| # | Severity | Problem | Status |
|---|---|---|---|
| L1 | 🔴 Critical | Anyone could register as ADMIN | ✅ Fixed in UI. **Backend must also reject `role: ADMIN` on `/api/auth/register`** — a direct API call can still send it. |
| L2 | 🔴 Critical | No route protection | ✅ Fixed (`ProtectedRoute`). Note: role is still read from localStorage, so a user who edits it can *see* admin pages — **the backend must check the token's role on every admin/driver endpoint** so no data comes back. |
| L3 | 🔴 Critical | Token never sent | ✅ Fixed (global interceptors). `window.open(...)` invoice PDF links (BookingHistory, PaymentSuccess) can't carry headers — they will fail if the backend secures `/invoice/pdf`. |
| L4 | 🟠 High | Driver types Driver ID manually (can view other drivers) | ❌ Open — needs backend to return driver id in login response or a `/me` endpoint |
| L5 | 🟠 High | Bookings looked up by phone only | ⚠ Partly — page now requires login, but any logged-in customer can still search any phone. Needs backend to filter by the token's user. |
| L6 | 🟠 High | Profile always blank | ✅ Fixed — reads `user` from login (shows name, mobile/phone, email, role if backend returns them) |
| L7 | 🟡 Medium | No 401 / expiry handling | ✅ Fixed |
| L8 | 🟡 Medium | Logout left `user` behind | ✅ Fixed |
| L9 | 🟡 Medium | Guests treated as CUSTOMER in header | ✅ Fixed |
| L10 | 🟡 Medium | No Login/Register in desktop nav; sidebar showed everything | ✅ Fixed — links depend on login state & role; Driver Profile now → `/profile` |
| L11 | 🟡 Medium | `[object Object]` errors | ✅ Fixed — inline error message |
| L12 | 🟢 Low | No loading state / no Register link | ✅ Fixed (forgot-password and show-password still not built) |
| L13 | 🟢 Low | No phone on register; accounts not linked to bookings | ❌ Open — needs backend field |

---

## 4. Pages by role

### Public / Customer
| Route | Page | Backend | Status |
|---|---|---|---|
| `/` | Home: Hero, **BookingSection**, Features, Tariffs, Routes | `POST /api/bookings` | ✅ renders; booking *(unverified)* |
| `/about`, `/contact` | static | — | ✅ |
| `/calculate` | CalculatePage (fare + coupon + confirm) | `GET /api/coupons/apply`, `POST /api/bookings` | ⚠ needs `location.state`; nothing in the app navigates here → orphan page |
| `/payment` | PaymentPage (Razorpay + bank transfer) | `/api/bank-details`, `/api/payments/create-order`, `/verify`, `/bank-transfer` | *(unverified)* |
| `/payment-success` | PaymentSuccessPage | invoice PDF | *(unverified)* |
| `/success` | SuccessPage | — | ⚠ only reached from unused PaymentComponent |
| `/booking-history` 🔒 | search by phone, auto-refresh 10s, cancel, invoice PDF | `/api/bookings/customer/phone/{phone}`, `/cancel`, `/invoice/pdf` | *(unverified)*; see L5 |
| `/invoice` 🔒 | InvoicePage (print/PDF) | `GET /api/bookings` (**all** bookings) + localStorage | ⚠ customer page loads every booking in the system |
| `/rating` 🔒 | RatingPage | `POST /api/ratings` | *(unverified)* |
| `/profile` 🔒 | ProfilePage — name, mobile/phone, email, role from login response | — | ✅ (fields depend on backend login response) |

🔒 = login required (see access table in §3).
| `/login`, `/register` | see §3 | `/api/auth/*` | *(unverified)* |

**Booking flow:** Home form → "Get Estimation" (client-side fare: ₹/km per cab type, `BASE_KM = 110` in `BookingSection.js`) → summary → **Pay Now** → `POST /api/bookings` (backend returns id, totalFare, driver) → saved to localStorage → `/payment` → Razorpay or bank transfer → `/payment-success`.

Booking statuses: `REQUESTED → DRIVER_ASSIGNED → ACCEPTED → DRIVER_REACHED → (OTP verified) → STARTED → COMPLETED → PAID`, or `CANCELLED`.

### Driver
| Route | Page | Status |
|---|---|---|
| `/driver/dashboard` | Enter Driver ID → load trips & earnings; Accept/Reject, Reached, Verify OTP, Start, Complete, Go Online/Offline, call/WhatsApp customer | *(unverified)*; L4; **Go Online button only appears inside a trip card** — a driver with no trips can't go online; "Completed Trips"/"Total KM" repeated on every card |
| `/driver/earnings` | Enter Driver ID → total earnings, trips, km | *(unverified)*; no error handling (crashes to blank on bad ID / backend down) |
| `/profile` | "Driver Profile" header link now points here (shows login user details) | ✅ |

### Admin
| Route | Page | Status |
|---|---|---|
| `/admin/dashboard` | totals, completed, cancelled, revenue + links | *(unverified)* |
| `/admin/bookings` | all bookings table | *(unverified)*; read-only (cannot assign driver / change status) |
| `/admin/drivers` | add driver, toggle AVAILABLE/BUSY | ❌ **hard-coded demo data in React state — nothing saved to backend; lost on refresh** |
| `/admin/revenue` | same numbers as dashboard | *(unverified)*; no error handling |
| `/admin/routes` | list/add/delete route pricing | *(unverified)* |
| `/admin/customers` | customers derived from bookings (not from registered users) | *(unverified)* |
| `/admin/payments` | paid bookings | *(unverified)* |
| `/admin/coupons` | create/edit/delete coupons | *(unverified)*; not in header nav (only dashboard tile) |

---

## 5. Other known issues

- **Hard-coded `http://localhost:8081`** still in ~20 page/service files (only Login/Register use `API_BASE`). Won't work on the Android app (phone's localhost) or in production. Replace with `API_BASE` from `src/services/auth.js` and set `REACT_APP_API_URL` in `.env`. ⚠ The auth interceptor only adds the token to URLs starting with `API_BASE`, so if `REACT_APP_API_URL` is changed before these files are migrated, their requests will go out **without** the token.
- Port mismatch: `DriverService.js`, `socketService.js`, `RatingComponent.js` use **8080** (currently unused, but live tracking via WebSocket would hit the wrong port).
- `BookingService.js` imports `./api`, which doesn't exist (unused, so build passes).
- `BookingSection.js:25-100` contains a hard-coded list of real driver names and phone numbers (unused) — personal data in source code.
- Header "Download App" links to `/downloads/yrdtaxi-android.apk` / `.exe` — `public/downloads/` does not exist → 404.
- `react-i18next` is used but i18next is never initialised; no translations exist.
- Live driver tracking (`LiveDriverMap`, `TrackingComponent`) and Google Maps (`BookingForm`, key is `"YOUR_GOOGLE_MAP_KEY"`) are not wired into any page.
- Header brand text has a stray quote: `TrustedRide"` (`Header.js:94`).
- Empty stray file named `{` in project root.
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
- [ ] Edit `role` in DevTools localStorage → page may open, but backend must return 401/403 for its data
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
- [ ] Booking History: search by phone shows bookings; status text correct; auto-refresh works
- [ ] Booking History: cancel booking works and status becomes CANCELLED
- [ ] Booking History: WhatsApp tracking button opens WhatsApp
- [ ] Invoice page shows only *this* customer's booking; Print/PDF works
- [ ] Rating page submits rating
- [ ] Profile shows name/email/mobile (L6) — depends on fields backend returns at login
- [ ] Contact & About pages render; phone link dials
- [ ] Dark/light theme toggle works and persists after refresh
- [ ] Unknown URL shows "Page Not Found"

### C. Driver
- [ ] Dashboard loads trips for the **logged-in** driver automatically (L4) — currently manual ID
- [ ] Invalid Driver ID → "Driver data not found"
- [ ] Go Online / Go Offline works **even with zero trips** — currently button hidden
- [ ] DRIVER_ASSIGNED trip: Accept → ACCEPTED; Reject → removed/unassigned
- [ ] ACCEPTED: "Driver Reached" → DRIVER_REACHED
- [ ] Wrong OTP → error; correct OTP → "OTP Verified"
- [ ] Start Ride only after OTP → STARTED
- [ ] Complete Ride → COMPLETED; earnings update
- [ ] Call Customer / Message Customer (WhatsApp) links work
- [ ] Earnings page shows total, completed trips, total km; handles bad ID without blank screen
- [ ] Driver Profile link opens `/profile`
- [ ] Customer's Booking History reflects each driver status change

### D. Admin
- [ ] Dashboard shows total / completed / cancelled / revenue matching backend data
- [ ] Bookings table lists all bookings with driver, status, fare, paid
- [ ] Drivers: add driver is **saved to backend** and survives refresh — currently NOT (local demo data)
- [ ] Drivers: toggle AVAILABLE/BUSY persists — currently NOT
- [ ] Revenue page numbers match dashboard
- [ ] Route pricing: add route → appears; delete → removed; persists after refresh
- [ ] Customers list: correct names, phones, booking counts
- [ ] Payments list shows only paid bookings
- [ ] Coupons: create, edit, delete; coupon applies on customer side
- [ ] Every admin page shows a message (not blank/crash) when backend is down

### E. Cross-cutting
- [ ] All pages usable at 360–400 px width (mobile sidebar opens/closes)
- [ ] No console errors on any page
- [ ] API base URL configurable via `.env` (not hard-coded localhost)
- [ ] Android (Capacitor) build runs with Node ≥ 22 and reaches the real backend URL
- [ ] "Download App" links point to real files
- [ ] `npm run build` succeeds with no lint warnings

---

## 7. Suggested fix order
1. ~~**Auth:** register role, route guards, auth header, 401 handling~~ (done — see §3).
2. **Config:** replace all hard-coded `http://localhost:8081` with `API_BASE` from `src/services/auth.js`; add `.env` with `REACT_APP_API_URL`.
3. **Identity:** Profile done. Still to do: use the logged-in user (`getUser()` / a `/api/auth/me` endpoint) for Driver ID (L4) and customer bookings (L5) instead of typed IDs/phones.
4. **Admin Drivers:** connect to backend CRUD.
5. ~~Header login-state links~~ (done). Backend: reject ADMIN on register, enforce role on every endpoint, filter bookings by token user.
6. Cleanup: delete unused components/services, stray `{` file, hard-coded driver list; fix lint warnings.
