# SaveMore MY — QC Technician Shift Earnings & Personal Expense Tracker

A responsive FinTech web application tailored to **Malaysian Employment Act 1955** payroll rules for QC Technicians, combining a live shift & overtime payslip simulator, interactive shift roster calendar (with 18th monthly OT cut-off), 1–5 year wealth projection, daily expense ledger, and monthly budget blueprint.

## Features

- **Malaysian Employment Act 1955 Payroll Engine** (`src/utils/payroll.js`)
  - Base Salary (`RM 1,900.00/mo`) & Fixed Transport Allowance (`RM 110.00/mo`) — prorated across actual calendar days (`28/29/30/31`)
  - **18th Monthly OT Cut-Off Rule:** Basic & Transport cover `1st – 30th/31st`, while OT, Shift Allowances, Meal Subsidies, Rest Day `2.0x`, and Public Holiday `3.0x` cover `Prev Month 19th – Current Month 18th` (days `19th – 30th/31st` roll automatically into next month's payslip)
  - **Nov 10 – Nov 30 Start Date Proration Toggle** (`21/30` days: Basic `RM 1,330.00`, Transport `RM 77.00`)
  - Statutory Rates: `ORP = RM 1,900 ÷ 26 = RM 73.08/day`, `HRP = ORP ÷ 8 = RM 9.135/hr`
  - **12-Hour Rotating Shifts (5/2 & 5/3):** Customizable Day (`RM 10/shift`) & Night (`RM 15/shift`) shifts, automatic 3h mandatory OT @ `1.5x` (`RM 41.11/shift`), and `RM 8.00/shift` meal subsidy
  - **Normal Working Hours (8am–5pm):** Customizable working days (0 auto-OT), voluntary OT hours (`0–104h` @ `1.5x`), configurable daily meal subsidy (`RM 5` / `RM 8` / `RM 0`), and optional `RM 10/day` shift allowance
  - **Extra Call-In Shifts:** Rest Day 12h (`2.0x` = `RM 200.96/shift`) & Public Holiday 12h (`3.0x` = `RM 228.37/shift`)
  - **Statutory Deductions:** EPF Employee `11%` (on Basic + Normal OT + Rest Day + PH, excluding allowances) & SOCSO/EIS (`~0.7%` of Gross)
- **Executive Dashboard & Targeted Savings Planner:** KPI cards, goal chips, feasibility status banner, Recharts visualizations, category progress bars, and one-click *Sync Max Save Capacity to Budget*.
- **Interactive Shift Calendar & 1–5 Year Projection:** Paint Morning 12h, Night 12h, Normal 8–5 (+ daily OT), Rest Day, or Public Holiday onto any date, plus 1/2/3/5-year wealth & EPF forecasting.
- **Daily Expense Log:** Malaysian payment methods (*Touch 'n Go eWallet*, *DuitNow Transfer*, *Debit Card*, *Online Banking*, *Cash*, *Touch 'n Go Card*), month/category filtering, and CSV export.
- **Monthly Budget Blueprint:** Separates 6 Living categories from *Savings & Investment* with Monthly & 12-Month Annualized projections.
- **Local Persistence & Portability:** Auto-saves to `localStorage`, plus CSV Export and JSON Backup/Restore.

## Local Development & Testing

Work and test new changes locally on the **`testing`** branch without touching live production:

```bash
git checkout testing
npm install
npm run dev
```

Pushing to `testing` runs a build check in GitHub Actions (`.github/workflows/deploy-testing.yml`) and **never** deploys to cPanel.

## Production Deployment (Automated via cPanel HTTPS UAPI — `main` Only)

When tested locally on `testing` and ready to release:

1. Merge `testing` → `main` and push.
2. GitHub Actions (`.github/workflows/deploy-live.yml`) automatically:
   - Builds `dist/` and syncs it onto **`main`**.
   - Calls cPanel HTTPS UAPI (`port 2083`) to run **Update from Remote** (`VersionControl/update`) and **Deploy HEAD Commit** (`VersionControlDeployment/create`).
   - `.cpanel.yml` executes `scripts/cpanel-deploy.sh`, copying `dist/` into `/home3/syafiqde/public_html/SaveMore/` and logging to `/home3/syafiqde/logs/savemore-deploy.log`.

### One-Time Auto-Deploy Setup (30 Seconds)

1. In **cPanel → Security → Manage API Tokens → Create**:
   - Name: `github-savemore` (no expiry) → copy the generated token.
2. In **GitHub Repo → Settings → Secrets and variables → Actions → Secrets**:
   - Add **`CPANEL_API_TOKEN`** = *(paste your cPanel API token)*
   - *(Optional)* Add **`CPANEL_HOST`** if your cPanel login hostname differs from `syafiqdev.xyz` (e.g. `server123.hostingprovider.com`).
   - *(Optional)* Add **`CPANEL_USERNAME`** (defaults to `syafiqde`).

### Viewing Deployment Logs

- **cPanel Deploy Log:** Open **cPanel → File Manager** and view `/home3/syafiqde/logs/savemore-deploy.log` (kept outside `public_html` for security). Every deploy appends a Malaysia-time (`MYT`) timestamp, branch, commit hash & message, every copied file, directory listing, and exit status.
- **GitHub Actions Build Summary:** Open any workflow run in the **Actions** tab on GitHub to view the formatted build log summary, artifact sizes, and `dist/` sync commit.
