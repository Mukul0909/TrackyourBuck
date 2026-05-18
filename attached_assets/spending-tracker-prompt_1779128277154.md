# Spending Tracker Web App — Full Product Specification Prompt

## Overview

Build a full-stack personal spending tracker web application that allows users to manually log their monthly expenses, visualise spending patterns through interactive dashboards, and export data to Excel and Power BI. The app should be intuitive, fast to use, and designed around the core insight that **spending visibility prevents financial regret**.

---

## Tech Stack

- **Frontend**: React.js with Tailwind CSS
- **Backend**: Python (FastAPI) or Node.js (Express)
- **Database**: SQLite (for local/simple deployments) or PostgreSQL (for production)
- **Export**: Excel via `openpyxl` (Python) or `xlsx` (Node.js); Power BI-compatible CSV/JSON export
- **Auth**: Optional — simple local login or no auth for single-user mode

---

## Core Features

### 1. Expense Entry (Friction-Free Logging)

- A prominent, always-accessible **"Add Expense" button** on every screen
- Quick-entry form with the following fields:
  - **Amount** (required) — numeric input with currency support (default: INR ₹)
  - **Category** (required) — dropdown with preset categories plus ability to add custom ones
  - **Date** (required) — defaults to today, but user can change it
  - **Description / Note** (optional) — short text field
  - **Payment Method** (optional) — Cash, UPI, Credit Card, Debit Card, Net Banking
  - **Tags** (optional) — free-form labels like "work", "family", "EMI"
- One-click submit — no multi-step form
- After submission, show a subtle confirmation toast and instantly reset the form for the next entry
- Support **bulk entry** — paste or upload a CSV of past expenses

---

### 2. Expense Categories

Default preset categories (user can rename, hide, or add custom ones):

- 🍽 Food & Dining
- 🛒 Groceries
- 🚗 Transport & Fuel
- 🏠 Rent & Housing
- 💡 Utilities (Electricity, Water, Internet)
- 🏥 Healthcare & Medical
- 🎬 Entertainment & Subscriptions
- 👗 Shopping & Clothing
- 📚 Education
- ✈️ Travel
- 💰 Savings & Investments
- 🎁 Gifts & Donations
- 📦 EMI / Loan Repayments
- 🛠 Maintenance & Repairs
- 🐾 Miscellaneous

---

### 3. Dashboard & Visualisations

The main dashboard should show a real-time view of the current month's spending with:

- **Total spent this month** — large prominent number
- **Remaining vs budget** — if a budget has been set (see Budget module)
- **Top 3 spending categories** — visible at a glance
- **Daily spend trend** — a line or bar chart showing spend per day in the current month
- **Category breakdown** — donut or pie chart showing % share of each category
- **Month-over-month comparison** — bar chart comparing last 3–6 months side by side
- **Biggest single transactions** — top 5 expenses this month in a list
- All charts must be **interactive** — hover for tooltips, click to drill down

---

### 4. Budget Management

- Set a **total monthly budget**
- Set **per-category budgets** individually
- Visual indicator (progress bar) showing how much of each budget has been consumed
- **Alert system**:
  - Warn the user (banner or toast notification) when they hit 80% of a budget
  - Alert when they exceed a budget
- Option to roll over unspent budget to the next month

---

### 5. History & Search

- Full **transaction history** view with pagination
- **Filter** by: date range, category, payment method, tags, amount range
- **Search** by description keyword
- Ability to **edit** or **delete** any past entry
- **Recurring expense detection** — if similar amounts appear every month, flag them as likely recurring and allow the user to mark them as such

---

### 6. Trends & Insights

- **Monthly summary** auto-generated at the end of each month
- **Trend analysis**: which categories are growing vs shrinking month-over-month
- **Average daily spend** for the current and past months
- **Biggest spending day** of the week (e.g. "You spend 40% more on weekends")
- **Anomaly detection**: flag unusually large single expenses compared to your average
- **Year-to-date summary**: total spent per category across the full year

---

### 7. Export Features

#### Excel Export
- Export to `.xlsx` format
- Sheets included:
  - **Sheet 1 — Raw Data**: all transactions with columns: Date, Category, Amount, Description, Payment Method, Tags
  - **Sheet 2 — Monthly Summary**: total per category per month in a pivot-style table
  - **Sheet 3 — Charts**: pre-built charts embedded in the Excel file (bar chart, pie chart)
- Support exporting by: current month, custom date range, or all time

#### Power BI Export
- Export a **clean, flat `.csv`** file structured for easy Power BI import
- Include a separate **metadata file** (JSON or README) explaining the column schema so Power BI relationships are easy to set up
- Optional: provide a **sample Power BI `.pbix` template** that auto-connects to the exported CSV

---

### 8. Settings & Personalisation

- **Currency selection** — INR, USD, EUR, GBP, etc.
- **First day of the month** setting (for users who track salary-to-salary cycles instead of calendar months)
- **Theme** — light and dark mode
- **Default category** — set a preferred category that pre-fills on the entry form
- **Data backup & restore** — export all data as JSON for backup, re-import to restore
- **Account management** (if multi-user): username, password change

---

### 9. UX & Design Principles

- Mobile-first, fully responsive layout — must work well on phone screens
- The **Add Expense button** should be a floating action button (FAB) always visible on mobile
- Minimal clicks to log an expense — target: 3 taps/clicks from open app to saved entry
- Keyboard shortcuts for power users (e.g. `N` to open new expense form)
- Empty state screens with helpful prompts when there's no data yet
- Subtle animations and micro-interactions for feedback (e.g. amount counter ticking up)
- No ads, no tracking, privacy-first

---

## Database Schema

### `transactions` table
| Column | Type | Notes |
|---|---|---|
| id | UUID / INT | Primary key |
| amount | DECIMAL | Required |
| category | VARCHAR | Required |
| date | DATE | Required |
| description | TEXT | Optional |
| payment_method | VARCHAR | Optional |
| tags | JSON / TEXT | Comma-separated or JSON array |
| is_recurring | BOOLEAN | Default false |
| created_at | TIMESTAMP | Auto |
| updated_at | TIMESTAMP | Auto |

### `budgets` table
| Column | Type | Notes |
|---|---|---|
| id | UUID / INT | Primary key |
| category | VARCHAR | NULL = overall monthly budget |
| amount | DECIMAL | Budget cap |
| month | DATE | First day of the month this applies to |

### `categories` table
| Column | Type | Notes |
|---|---|---|
| id | UUID / INT | Primary key |
| name | VARCHAR | Display name |
| icon | VARCHAR | Emoji or icon code |
| color | VARCHAR | Hex colour for charts |
| is_default | BOOLEAN | Preset vs user-created |

---

## API Endpoints (if building with REST backend)

```
POST   /api/transactions          — Create new expense
GET    /api/transactions          — List (with filters: month, category, search)
GET    /api/transactions/:id      — Get single
PUT    /api/transactions/:id      — Update
DELETE /api/transactions/:id      — Delete

GET    /api/summary/monthly       — Aggregated monthly summary
GET    /api/summary/category      — Per-category breakdown
GET    /api/summary/trends        — Month-over-month trend data

GET    /api/budgets               — List all budgets
POST   /api/budgets               — Create/update budget
DELETE /api/budgets/:id           — Delete budget

GET    /api/export/excel          — Download .xlsx
GET    /api/export/csv            — Download Power BI-ready .csv

GET    /api/categories            — List categories
POST   /api/categories            — Add custom category
PUT    /api/categories/:id        — Update
DELETE /api/categories/:id        — Delete
```

---

## Nice-to-Have (Phase 2 Features)

- **Voice input** for quick expense logging ("₹500 on dinner")
- **Recurring expense auto-logging** — set it once, auto-adds monthly
- **Split expense** — mark a transaction as shared and track who owes what
- **Income tracking** — log income sources and show net savings rate
- **Financial goal setting** — "Save ₹50,000 by December" with progress tracker
- **WhatsApp / Telegram bot integration** — log expenses by sending a message
- **Bank SMS parser** — paste a bank SMS and auto-extract amount, merchant, and date
- **Multi-currency support** — log in any currency, convert to home currency using live rates

---

## Folder Structure (Suggested)

```
/spending-tracker
  /frontend
    /src
      /components
        AddExpenseForm.jsx
        Dashboard.jsx
        TransactionList.jsx
        BudgetPanel.jsx
        Charts/
          CategoryPie.jsx
          DailyTrend.jsx
          MonthComparison.jsx
      /pages
        Home.jsx
        History.jsx
        Budgets.jsx
        Settings.jsx
        Export.jsx
      /utils
        formatCurrency.js
        dateHelpers.js
      App.jsx
  /backend
    main.py (or index.js)
    /routes
    /models
    /services
      export_service.py
      summary_service.py
    database.py
  /exports
    (generated Excel and CSV files land here)
  README.md
```

---

## Summary of Priorities

| Priority | Feature |
|---|---|
| P0 — Must Have | Expense entry, categories, monthly dashboard, Excel export |
| P1 — Should Have | Budgets, history + search, Power BI CSV export, trends |
| P2 — Nice to Have | Recurring detection, anomaly alerts, dark mode, mobile FAB |
| P3 — Phase 2 | Voice input, bank SMS parser, income tracking, Telegram bot |
