# Stage 1 Project Audit — Fresh Wash (@Hindustan)

## 1. Original Source Summary (`01_Original/`)
The untouched original prototype uploaded in `hostel-laundry-tracker.zip` uses a multi-page role-based architecture with inline JavaScript and `localStorage` persistence:
- `index.html` — Role Selection Home ("Who are you?")
- `student-login.html` / `student-dashboard.html` — Student Portal (Submit, My Laundry, History, Profile)
- `staff-login.html` / `staff-dashboard.html` — Staff Portal (Requests, Status Update, Photo Preview, History, Profile)
- `admin-login.html` / `admin-dashboard.html` — Administration Portal (Stats, Search, Reports, Data Management)
- `styles.css` — Shared blue-themed responsive stylesheet
- `shared.js` — `localStorage` helpers, uppercase password conversion, 10-digit mobile validation

All original files are preserved untouched in `01_Original/`.

## 2. UI / UX Corrections Applied in `02_Development/`
- **Typography Scale Upgrade**: Upgraded root typography from `clamp(16px, 4.1vw, 18px)` to a proportional Minor Third (~1.20) mobile scale anchored at `--fs-base: clamp(18px, 4.6vw, 20.5px)` with clear hierarchy (`--fs-xs` through `--fs-2xl`).
- **Larger Touch Targets & Buttons**:
  - Primary/secondary `.btn` height increased from `54px` to **`64px`**, padding `16px 24px`, font-size `var(--fs-md)`.
  - Header `.back-btn` and `.chip-btn` increased to `min-height: 48px`.
  - `.role-card` increased from `92px` to **`110px`** min-height with larger icons (`68px`).
  - `.quick-btn` increased from `92px` to **`112px`** min-height with `32px` icons.
  - `.form-input` increased from `52px` to **`58px`** min-height.
  - `.bottom-nav` enlarged to **`78px`** min-height with `26px` icons and extra shell bottom padding (`124px`) so content never hides behind navigation.
- **Modularization**: All inline `<script>` blocks extracted into dedicated modules under `02_Development/www/js/` and styles under `02_Development/www/css/styles.css`.
- **Brand Logo Integration**: The uploaded Fresh Wash logo (`1000025318.png`, which originally contained JPEG bytes) was properly re-encoded as true PNG files across:
  - `assets/logo.png` (root)
  - `02_Development/assets/logo.png`, `icon.png`, `splash.png`
  - `02_Development/www/assets/logo.png` (used in UI home hero, login headers, loading overlay, and favicon)
  - `02_Development/assets/android-icons/` (pre-generated exact-size launcher icons for `mdpi`, `hdpi`, `xhdpi`, `xxhdpi`, `xxxhdpi` + round + adaptive foreground + splash drawables).

## 3. Android Packaging & Cloud Build Readiness
- Capacitor 6 (`package.json` + `capacitor.config.json`) configured with `appId: "com.hindustan.freshwash"` and `webDir: "www"`.
- `02_Development/build-apk.sh` automatically checks/installs Java 17 & Android SDK 34, runs `npm install`, initializes `android/`, **replaces ALL default Capacitor launcher icons, adaptive foregrounds, background colors (`#016aea`), and splash screens with the uploaded Fresh Wash logo**, syncs Capacitor, compiles `./gradlew assembleDebug`, and outputs `05_Android_Builds/fresh-wash-debug.apk`.
- `.github/workflows/android-build.yml` runs the exact same build automatically in GitHub Actions and uploads `fresh-wash-debug.apk` as a downloadable artifact.

## 4. Database Readiness (`03_Database/`)
- `01_schema.sql` — Normalized PostgreSQL schema with `laundry_status` enum, constraints (`room_number` digits, `mobile_number` 10 digits), generated `total_clothes` column, and audit triggers.
- `02_rls_policies.sql` — Supabase Row Level Security policies separating Student, Staff, and Admin access.
- `03_seed_demo_data.sql` — Demonstration seed records matching Fresh Wash (@Hindustan) workflows.
