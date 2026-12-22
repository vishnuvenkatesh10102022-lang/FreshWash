# Hostel Laundry Tracker — Multi-Page Role Architecture

Each role has its own dedicated login page and separate dashboard page:

- `index.html` — Role Selection Home ("Who are you?")
- `student-login.html` → `student-dashboard.html` — Student Login & Dedicated Dashboard (Home, Submit, My Laundry, History, Profile)
- `staff-login.html` → `staff-dashboard.html` — Laundry Staff Login & Dedicated Dashboard (Dashboard, Requests, Status, History, Profile)
- `admin-login.html` → `admin-dashboard.html` — Administration Login & Dedicated Dashboard (Dashboard, Search, Reports, Profile & Data Management)
- `styles.css` — Shared blue-themed responsive UI with `clamp()` typography
- `shared.js` — Shared `localStorage` state, uppercase-only password conversion, and 10-digit mobile validation
