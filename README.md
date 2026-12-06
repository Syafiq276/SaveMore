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

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## cPanel Deployment (Separate Live & Testing Branches)

### Method 1: cPanel Git™ Version Control (`repositories/` → `public_html/`) — Zero Secrets Needed

cPanel clones Git repos into `/home/<user>/repositories/...` instead of `public_html/`. To handle this automatically without needing Node.js on cPanel:

1. Push source code to **`testing`** or **`main`**.
2. GitHub Actions automatically builds `dist/`, generates a `.cpanel.yml` deployment file inside it, and publishes the compiled static site to dedicated deploy branches:

| Source Branch | Auto-Built Branch for cPanel | Default Target Folder (`.cpanel.yml`) | Environment Badge |
| :--- | :--- | :--- | :--- |
| `testing` | **`deploy-testing`** | `$HOME/public_html/testing/` | Amber **TESTING** pill |
| `main` | **`deploy-live`** | `$HOME/public_html/` | Clean production UI |

3. In **cPanel → Git™ Version Control → Create**, clone `https://github.com/Syafiq276/SaveMore.git` twice (two isolated repos):
   - **Testing repo:** Repository Path `/home/<user>/repositories/savemore-testing`, Checked-out Branch = **`deploy-testing`**
   - **Live repo:** Repository Path `/home/<user>/repositories/savemore-live`, Checked-out Branch = **`deploy-live`**
4. In each cPanel repo, open **Manage → Pull or Deploy → Update from Remote**, then click **Deploy HEAD Commit**. The `.cpanel.yml` file copies `index.html`, `.htaccess`, and `assets/` from `repositories/` straight into `public_html/` (or `public_html/testing/`) without deleting unrelated folders.

> **Using a subdomain or custom folder?** In **GitHub Repo → Settings → Secrets and variables → Actions → Variables** (not Secrets), optionally set:
> - `CPANEL_LIVE_PATH` (e.g. `$HOME/savemore.yourdomain.com/`)
> - `CPANEL_TESTING_PATH` (e.g. `$HOME/testing.yourdomain.com/`)

### Method 2 (Optional): Automatic FTP Push from GitHub Actions

If you want pushes to auto-upload to cPanel without clicking *Pull or Deploy* in cPanel, add these **Repository Secrets** (`Settings → Secrets and variables → Actions → Secrets`):

- `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`
- `FTP_SERVER_DIR_LIVE` (e.g. `/public_html/`)
- `FTP_SERVER_DIR_TESTING` (e.g. `/public_html/testing/`)
- *(Optional)* `FTP_PROTOCOL` (`ftps` default), `FTP_PORT` (`21` default)
