# EduPulse

**Your Academic Life, Organized.**  
*Study Smart. Stay Organized. Spend Wisely.*

## 1. Project Description

EduPulse is a full-stack student productivity and personal finance management web application. It helps individual students organize their academic lives (subjects, semesters, grades, assignments, timetable, attendance) and manage their personal finances (accounts, income/expenses, transfers, savings goals, and daily safe-to-spend budget) in one place.

## 2. Main Features

- **Student & Administrator Portals**: Role-based access control with separate login flows and privacy-preserving admin management.
- **Student Dashboard**: At-a-glance overview of subjects, upcoming deadlines, today's classes, balances, and daily safe-to-spend.
- **Academic Tracker**: Semesters, subjects, credit hours, and assessment marks/grades.
- **Assignment & Deadline Tracker**: Priority levels, statuses, overdue detection, and automated Cloudflare Cron reminders.
- **Weekly Timetable**: Class scheduling with automatic overlap detection.
- **Attendance Tracker**: Present, Late, Absent, and Excused tracking with consistent percentage calculation.
- **Personal Finance & Daily Safe-to-Spend**: Integer-sen accounting, multi-account tracking, transfers, and dynamic daily safe-to-spend calculation.
- **Savings Goals**: Goal tracking with reserved savings excluded from spendable funds.
- **Notification Centre**: In-app notifications and reminder preferences.

## 3. Technology Stack

- **Frontend**: React, TypeScript, Vite, Lucide Icons, CSS3
- **Backend**: Cloudflare Workers, Hono
- **Database**: Cloudflare D1 (SQLite-compatible SQL)
- **Scheduling**: Cloudflare Cron Triggers
- **Source Control**: Git & GitHub

## 4. Application Architecture

EduPulse runs as a full-stack Cloudflare Worker:
- `src/worker/`: Hono API routes, PBKDF2 authentication, D1 queries, and Cron Trigger handler.
- `src/client/`: React SPA served via Cloudflare Workers Static Assets (`dist/client`).
- `migrations/`: Versioned SQLite migrations for Cloudflare D1.

## 5. Project Folder Structure

```text
edupulse/
├── migrations/
│   └── 0001_initial.sql
├── src/
│   ├── client/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   └── worker/
│       ├── lib/
│       ├── routes/
│       ├── cron.ts
│       ├── index.ts
│       └── types.ts
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── wrangler.jsonc
```

## 6. Installation Instructions

```bash
npm install
```

## 7. Local Development Instructions

1. Copy `.env.example` to `.dev.vars` and set your local secrets.
2. Apply local D1 migrations:
   ```bash
   npm run db:migrate:local
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## 8. Cloudflare D1 Setup & Migrations

Create a D1 database in Cloudflare:
```bash
npx wrangler d1 create edupulse-db
```
Update `database_id` in `wrangler.jsonc`, then apply migrations:
```bash
npm run db:migrate:remote
```

## 9. Deployment Instructions

```bash
npm run deploy
```
Or connect your GitHub repository to **Cloudflare Workers Builds** for automated deployments.

## 10. Environment Variable Documentation

- `SESSION_SECRET`: Secret key for session signing.
- `ADMIN_PROVISION_SECRET`: Secret header (`X-Admin-Provision-Secret`) required to provision administrator accounts via `POST /api/auth/provision-admin`.
- `ENVIRONMENT`: `development` or `production`.

## 11. Screenshots

*(Add screenshots of the Student Dashboard, Assignments, Timetable, and Personal Finance pages here.)*

## 12. Future Improvements

- Web Push service worker integration for offline browser notifications.
- Interactive charts for monthly spending trends and category breakdowns.
- Custom university grading scale presets.
