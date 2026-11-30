# K3 Inspect — Static Demo

A static HTML/CSS/JS demo of **K3 Inspect (SIMS)**, the CCN daily K3 (occupational health & safety)
inspection system built for Stamford Tyres / PT Central Cintra Nusantara. The original app is built
with Laravel 12, Blade, Alpine.js and MySQL. This demo needs no backend or build step: every screen
and business rule runs in the browser, and data is stored in `localStorage`.

## Running

Open `index.html` in a browser, or serve the folder with any static server:

```bash
npx serve .
# or
python -m http.server
```

The UI fonts and the Excel library (SheetJS) are loaded from public CDNs, so Excel export needs an
internet connection.

## Demo accounts

The login page has one-click buttons for each role. To sign in manually, enter the badge number or
username together with the password:

| Role | Login | Password |
|---|---|---|
| Admin | `ADMIN` | `admin123` |
| Inspector | `201187` (Muhamad Arifin) | `password` |
| Pengawas (Supervisor) | `1632095` (Rista Widya Fera) | `password` |
| Foreman | `3112601` | `password` |

All 40 employees from the original seeder can log in with the password `password`. You can switch
roles from the avatar menu ("Ganti peran (demo)"). The **Reset data demo** button in the sidebar
restores the sample data.

## Features

- **Dashboard**: today's sessions, TDK findings, compliance rate compared with last week, high-risk
  areas, the latest sessions, and sessions still unverified after 3 or more days.
- **Daily K3**:
  - Create a session. The form changes with the role (Inspector, Pengawas, or Admin choosing which
    of the two to act as).
  - Add up to 3 work areas, each with a risk level and its hazard forms.
  - Fill the 21-item OK/TDK/NA checklist (Pengawas).
  - Fill the hazard forms in two columns: CCC (Inspector) and CCFV (Pengawas).
  - Sign with a signature pad. The flow is `draft → submitted → verified`, and each step checks the
    same blocking conditions as the original app.
- **Weekly Inspection**: one session per area per month, 4 weeks of Y/N answers, then submit and close.
- **History**: Daily and Weekly tabs with filters. Inspectors and Foremen see only their own sessions.
- **Verifikasi Pengawas report**: an on-screen preview and an `.xlsx` download in the same layout as
  the original export (one sheet per month, Mon–Sat week blocks plus INSPECTION / PJO columns).
- **Profile**: edit your details and change your password.
- **Kelola Karyawan** (Supervisor and Admin): add employees, change role, move department or crew,
  reset password, activate or deactivate.
- **Pengaturan Formulir** (Supervisor and Admin): hazard forms with categories and questions, an icon
  library with upload, and the daily checklist items.
- **Master Data / Transaction Data** (Admin): CRUD screens for all 15 tables, with search,
  pagination and Excel export. Excel import shows the template only.

## Structure

```
index.html              App shell + script includes
assets/css/app.css      Theme tokens and components (mirrors the original Tailwind theme)
assets/img/             CCN logo and hazard pictograms
assets/js/store.js      localStorage data layer with the original prefixed IDs (SESS-001, AREA-0001…)
assets/js/seed.js       Master data from the Laravel seeders + generated sample transactions
assets/js/services.js   Daily inspection workflow rules (permissions, blockers, submit/verify)
assets/js/auth.js       Demo login / role checks
assets/js/router.js     Hash router, sidebar and topbar
assets/js/ui.js         Formatting, badges, modal/drawer/toast, signature pad
assets/js/pages/*.js    One file per module
```

## Differences from the original

- There is no server: all data lives only in the current browser's `localStorage`.
- Passwords are stored in plain text, for demo purposes only.
- Excel import is not processed. Sample sessions are generated relative to today's date so the
  dashboard always has data.
