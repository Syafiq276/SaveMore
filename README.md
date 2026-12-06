# SaveMore MY — QC Technician Shift Earnings & Personal Expense Tracker

A responsive FinTech web application tailored to **Malaysian Employment Act 1955** payroll rules for QC Technicians, combining a live shift & overtime payslip simulator, targeted savings planner, daily expense ledger, and monthly budget blueprint.

## Features

- **Malaysian Employment Act 1955 Payroll Engine** (`src/utils/payroll.js`)
  - Base Salary (`RM 1,900.00/mo`) & Fixed Transport Allowance (`RM 110.00/mo`)
  - **Nov 10 – Nov 30 Start Date Proration Toggle** (`21/30` days: Basic `RM 1,330.00`, Transport `RM 77.00`)
  - Statutory Rates: `ORP = RM 1,900 ÷ 26 = RM 73.08/day`, `HRP = ORP ÷ 8 = RM 9.135/hr`
  - **12-Hour Rotating Shifts (5/2 & 5/3):** Customizable Day (`RM 10/shift`) & Night (`RM 15/shift`) shifts, automatic 3h mandatory OT @ `1.5x` (`RM 41.11/shift`), and `RM 8.00/shift` meal subsidy
  - **Normal Working Hours (8am–5pm):** Customizable working days (0 auto-OT), voluntary OT hours (`0–104h` @ `1.5x`), configurable daily meal subsidy (`RM 5` / `RM 8` / `RM 0`), and optional `RM 10/day` shift allowance
  - **Extra Call-In Shifts:** Rest Day 12h (`2.0x` = `RM 200.96/shift`) & Public Holiday 12h (`3.0x` = `RM 228.37/shift`)
  - **Statutory Deductions:** EPF Employee `11%` (on Basic + Normal OT + Rest Day + PH, excluding allowances) & SOCSO/EIS (`~0.7%` of Gross)
- **Executive Dashboard & Targeted Savings Planner:** KPI cards, goal chips, feasibility status banner, Recharts visualizations, category progress bars, and one-click *Sync Max Save Capacity to Budget*.
- **Daily Expense Log:** Malaysian payment methods (*Touch 'n Go eWallet*, *DuitNow Transfer*, *Debit Card*, *Online Banking*, *Cash*, *Touch 'n Go Card*), month/category filtering, and CSV export.
- **Monthly Budget Blueprint:** Separates 6 Living categories from *Savings & Investment* with Monthly & 12-Month Annualized projections.
- **Local Persistence & Portability:** Auto-saves to `localStorage`, plus CSV Export and JSON Backup/Restore.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## cPanel Auto-Deploy (Separate Live & Testing Branches)

This repo includes two isolated GitHub Actions workflows so testing changes never touch live production:

| Branch | Workflow | Environment Badge | Target cPanel Directory Secret |
| :--- | :--- | :--- | :--- |
| `testing` | `.github/workflows/deploy-testing.yml` | Shows amber **TESTING** badge in header | `FTP_SERVER_DIR_TESTING` (e.g. `/public_html/testing/` or staging subdomain root) |
| `main` | `.github/workflows/deploy-live.yml` | Clean production UI (no badge) | `FTP_SERVER_DIR_LIVE` (e.g. `/public_html/` or `/public_html/savemore/`) |

### One-Time Setup in GitHub

Go to **GitHub Repo → Settings → Secrets and variables → Actions → New repository secret** and add:

- `FTP_SERVER` — Your cPanel FTP hostname (e.g. `ftp.yourdomain.com`)
- `FTP_USERNAME` — Your cPanel FTP username
- `FTP_PASSWORD` — Your cPanel FTP password
- `FTP_SERVER_DIR_LIVE` — Live folder with trailing slash (e.g. `/public_html/`)
- `FTP_SERVER_DIR_TESTING` — Separate testing folder with trailing slash (e.g. `/public_html/testing/` or `/testing.yourdomain.com/`)
- *(Optional)* `FTP_PROTOCOL` — `ftps` (default) or `ftp`
- *(Optional)* `FTP_PORT` — `21` (default)

### Recommended Release Flow

1. Develop & push changes to the `testing` branch → auto-deploys to your testing URL.
2. Verify everything on your testing site.
3. Open a Pull Request (or merge) from `testing` into `main` → auto-deploys to Live Production.
