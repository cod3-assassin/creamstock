# CreamStock

**CreamStock** is a responsive web application for managing an ice cream factory and cold-chain warehouse. All modules are connected through a single reactive React Context (`FactoryContext`) so every action—restocking ingredients, completing a production batch, dispatching an order, paying an invoice, or updating settings—updates stock levels, storage utilization, alerts, dashboards, and reports in real time.

---

## Table of Contents

- [How the Factory Connects](#how-the-factory-connects)
- [Features & Modules](#features--modules)
- [How to Use CreamStock (Step-by-Step)](#how-to-use-creamstock-step-by-step)
- [Demo Mode vs Live Mode](#demo-mode-vs-live-mode)
- [Custom Dropdowns & Entries](#custom-dropdowns--entries)
- [Reports & CSV Export](#reports--csv-export)
- [Design System & Customization](#design-system--customization)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Local Development](#local-development)
- [Data Storage & Limitations](#data-storage--limitations)

---

## How the Factory Connects

CreamStock models the full ice cream manufacturing and dispatch flow as one connected system:

```text
Suppliers ──► Raw Materials ──► Production ──► Cold Storage
                                     │                │
                                     ▼                ▼
                              Products & Boxes ──► Sales Orders ──► Billing (Invoices)
                                                                           │
                                                                           ▼
                                                              Dashboard & Reports
```

### Automatic Cross-Module Effects

| Action | Automatic Impact Across the App |
| --- | --- |
| **Complete a Production Batch** | Adds finished `outputUnits` to the matching **Product** stock, deducts linked **Raw Materials** and **Packaging/Boxes**, increases target **Storage** `used` capacity, recalculates yield & low-stock alerts, and logs an entry in the **Live Activity Feed**. |
| **Revert or Delete a Completed Batch** | Cleanly reverses the product stock, raw material quantities, packaging consumed, and storage space using the `stockApplied` flag (preventing double-counting). |
| **Dispatch or Deliver a Sale Order** | Deducts sold quantities from **Products**, deducts optional **Packaging/Boxes**, frees space in the selected **Storage** room, and updates revenue KPIs (tracked via `stockDeducted`). |
| **Generate Invoice from Sale** | Creates a linked invoice pre-filled with customer details, order items, and GST rate from the sale order (or Settings default). |
| **Mark Invoice as Paid** | Updates **Billing**, **Dashboard** revenue/outstanding KPIs, **Reports** collection health, and sidebar notification badges instantly. |
| **Delete a Linked Invoice** | Unlinks the associated sales order so a replacement invoice can be generated cleanly. |
| **Rename a Supplier, Storage Room, or Product** | Propagates the new name automatically to linked raw materials, production batches, sales orders, and invoices. |
| **Update Settings** | Applies new currency symbol, default GST %, `lowStockBuffer`, date format, company profile, and `showZeroStock` visibility immediately across every screen, invoice, and chart. |

---

## Features & Modules

- **Dashboard (`/`)** — Operations flow pipeline (Suppliers → Raw Stock → Production → Storage → Sales → Billing), live KPI cards, recent production runs, low-stock and expiry alerts, cold storage capacity bars, and a live cross-module activity feed.
- **Raw Materials (`/raw-materials`)** — Ingredient inventory with stock progress bars, reorder thresholds, expiry countdowns, supplier & storage links, and a quick **Restock** modal.
- **Suppliers (`/suppliers`)** — Vendor directory showing contact details, supplied material tags, live count of linked ingredients, and total stock value currently held from each vendor.
- **Storage (`/storage`)** — Cold room, freezer, dry store, and warehouse tracker with temperature readouts, utilization bars, free/over-capacity status, and linked materials/batches.
- **Production (`/production`)** — Batch logging with sequential batch numbers (`B-2026-XXX`), mix input vs output units, wastage tracking, yield %, storage assignment, packaging auto-calculation, raw material consumption rows, and one-click **Complete**.
- **Products (`/products`)** — Finished SKU catalogue with stock levels, produced vs sold counts, unit cost, selling price, profit margin pills, and a quick **Adjust Stock** (`+/-`) modal.
- **Boxes & Packaging (`/boxes`)** — Track single boxes, cartons, carry bags, trays, and master cartons with target stock bars, operational usage counts, and a quick **Restock** modal.
- **Sales Orders (`/sales`)** — Customer order management with live GST calculation from Settings, stock availability checks, optional dispatch storage & packaging deduction, one-click **Dispatch / Deliver**, and **+ Invoice** creation.
- **Billing & Invoices (`/billing`, `/billing/:id`)** — Invoice list with linked order references, one-click **Paid** toggle, printable Tax Invoice detail view (`/billing/:id`), and import shortcut from uninvoiced sales orders.
- **Reports & Analytics (`/reports`)** — 4-tab analytics console with timeframe filters (`All Time`, `Last 7 Days`, `Last 30 Days`), interactive Recharts visualizations, ledgers, and per-tab **CSV export**.
- **Settings (`/settings`)** — Company profile, default GST %, currency symbol, low-stock buffer, date format, zero-stock visibility, **Demo / Live** mode switcher, and demo reset control.
- **Global Alerts & Navigation** — Live sidebar badges show low-stock counts, active batches, pending orders, unpaid invoices, and near-full storage rooms; the topbar bell opens a live alerts popover from any page.
- **Confirmation Dialogs** — Every delete, reset, and mode-switch action uses a styled `ConfirmDialog` showing the target record and a **"What will happen"** checklist of any cross-module stock reversions.
- **Responsive Design** — Adapts cleanly from desktop (`lg+` full tables) to tablet (`sm–lg` 2-column card grids) and mobile (single-column cards, slide-out sidebar drawer, and viewport-aware portal dropdowns).

---

## How to Use CreamStock (Step-by-Step)

1. **Configure Factory Defaults** — Open **Settings** to enter your company name, address, GSTIN, phone, email, currency symbol, default GST %, date format, and low-stock buffer multiplier.
2. **Add Storage Rooms & Suppliers** — In **Storage**, create your cold rooms, freezers, and dry stores with capacities and temperatures. In **Suppliers**, add your dairy, sweetener, flavour, and packaging vendors.
3. **Stock Raw Materials & Packaging** — Add ingredients in **Raw Materials** (assigning a supplier, storage room, unit cost, reorder level, and expiry date) and empty packs in **Boxes & Packs**. Use the quick **Restock** button whenever new deliveries arrive.
4. **Create Finished Products (SKUs)** — In **Products**, define each flavour/size with SKU code, selling price, cost price, opening stock, and reorder level. Margins calculate automatically.
5. **Run Production Batches** — In **Production**, click **Log Batch**, pick a product, enter mix input (kg) and output units, choose a target cold room, link packaging and raw materials used, and mark **Completed** (or save as Draft/In Progress and click **Complete** later). Stock and storage update automatically.
6. **Create & Dispatch Sales Orders** — In **Sales**, create an order with customer details and line items. Click **Dispatch** when stock leaves the warehouse (deducts products, packaging, and storage capacity) and **Deliver** once received.
7. **Generate & Manage Invoices** — Click **+ Invoice** directly on a sales order (or use **New Invoice → Import from uninvoiced sales order** in **Billing**). Open any invoice to view the print-ready Tax Invoice and click **Print / PDF**, or click **Paid** when payment arrives.
8. **Monitor Performance & Reorder** — Use **Dashboard** for daily snapshots and **Reports** to track profit margins, batch yield trends, expiring materials, customer receivables, and reorder budgets. Export any tab to CSV.

---

## Demo Mode vs Live Mode

CreamStock includes two built-in data modes controlled from **Settings → Data mode**. The active mode badge (`Demo` or `Live`) is always visible at the bottom of the sidebar.

### Demo Mode (Default)
- **What it is:** Starts pre-loaded with realistic, interconnected sample data—suppliers, raw materials, cold rooms, finished ice cream SKUs, packaging boxes, production batches, sales orders, linked invoices, and sample activity logs.
- **Best for:** Exploring the app, testing cross-module calculations (completing a batch, dispatching an order, generating invoices, switching settings), and demonstrations.
- **How to restore:** Click **Settings → Reset all data** at any time to restore the default sample dataset without reloading the page.

### Live Mode
- **What it is:** Starts with a completely empty database across all inventory, production, sales, billing, storage, and packaging collections so you can enter your own real records from scratch.
- **Best for:** Actually running or piloting your factory inventory using your own suppliers, recipes/batches, SKUs, and customer orders.
- **Persistence:** Everything you add persists automatically in your browser's `localStorage` between refreshes and sessions.

### Switching Between Demo & Live Mode
1. Navigate to **Settings → Data mode**.
2. Click **Demo mode** or **Live mode**.
3. Read and confirm the **ConfirmDialog** prompt (switching updates the app immediately without needing a manual page refresh).

> **Important:** Switching between Demo and Live mode **clears all existing records** stored in your browser. Export any reports you want to keep via **Reports → Export CSV** before switching or resetting.

---

## Custom Dropdowns & Entries

All dropdown menus render through a React Portal (`createPortal`) so they always float cleanly above cards, tables, modals, and footers, flip upward near the bottom of the screen, and stay inside mobile viewports.

Where preset options may not cover your factory's needs, dropdowns support **custom entries**: type any name that is not in the list, select **`+ Add custom: "..."`** (or press `Enter`), and the value is accepted with a **`Custom`** badge.

Custom entry is enabled on:
- **Raw Materials:** Category, Unit, Supplier, Storage location
- **Production:** Product, Storage location, Packaging consumed, Raw materials used
- **Products:** Flavour, Pack size, Unit
- **Boxes & Packs:** Packaging type, Material, Fits product size
- **Storage:** Storage type
- **Sales Orders:** Dispatch storage, Packaging used, Line item products
- **Billing / Invoices:** Line item products

---

## Reports & CSV Export

Open **Reports** and switch between four focused tabs. Use the timeframe selector (`All Time`, `Last 7 Days`, `Last 30 Days`) and click **Export CSV** to download data for the active tab:

- **Overview:** Inventory value, total invoiced, gross profit, collection rate, low-stock reorder estimate, Revenue vs Cost vs Profit bar chart, Stock Value Mix donut, Cash Collection Health bar, and Product Profitability table.
- **Production & Yield:** Total output, mix consumed (kg), wastage rate, average yield, Output vs Wastage chart, Batch Yield % Trend line chart (with a 90% target reference line), and Batch Efficiency ledger.
- **Inventory & Storage:** Raw material & product valuations, storage utilization, estimated reorder cost, Storage Utilization stacked bar chart, Supplier Stock Exposure chart, Expiry Watchlist, and Reorder Plan table.
- **Sales & Billing:** Period orders, paid revenue, outstanding/overdue balance, average order value, Revenue by Customer donut, Invoice Status donut, and Customer Receivables ledger.

---

## Design System & Customization

All colors, fonts, frosted-glass tokens, radii, and elevation shadows are **centralized in a single file**: [src/index.css](file:///home/wasim/Desktop/Projects-2027/creamstock/src/index.css).

- **Colors:** Defined via Tailwind v4 `@theme` CSS custom properties (`--color-cream-*`, `--color-berry-*`, `--color-mint-*`, `--color-mango-*`, `--color-chili-*`, `--color-sky-*`, `--color-plum-*`, `--color-cocoa-*`). Charts (Recharts) and toasts reference these CSS variables directly.
- **Fonts:** Loaded in [index.html](file:///home/wasim/Desktop/Projects-2027/creamstock/index.html) and mapped via `--font-display` (`Plus Jakarta Sans`), `--font-sans` (`Inter`), and `--font-mono` (`JetBrains Mono`).
- **Glass Surfaces:** Reusable utility classes (`.glass-surface`, `.glass-surface-strong`, `.glass-panel`, `.glass-dropdown`, `.glass-hover`).

To re-theme the entire application, edit only `src/index.css`.

---

## Tech Stack

- **React 19** + **Vite 8**
- **React Router 7** for client-side routing
- **Tailwind CSS v4** (`@tailwindcss/vite`) with centralized `@theme` tokens
- **Framer Motion** for subtle transitions and modal/menu animations
- **Recharts** for interactive responsive analytics charts
- **Lucide React** for icons
- **React Hot Toast** for notifications
- **ESLint** with React Hooks & React Refresh checks

---

## Project Structure

```text
src/
├── components/
│   ├── layout/          # AppLayout, Sidebar, Topbar, PageHeader
│   └── ui/              # Button, Card, ConfirmDialog, Dropdown, EmptyState,
│                        # FormIntro, Input, Modal, Pill, StatCard, Table, Toast
├── contexts/
│   ├── AppProvider.jsx      # Composes SettingsProvider + FactoryProvider
│   ├── SettingsContext.jsx  # Company profile, GST, currency, date & display prefs
│   └── FactoryContext.jsx   # Unified factory state, cross-module effects & stats
├── data/                # Seed datasets for Demo mode & preset dropdown options
├── lib/                 # calc.js, format.js, storage.js, config.js, options.js
├── pages/
│   ├── dashboard/       # Operations flow, KPIs, alerts, storage & activity feed
│   ├── rawMaterials/    # Raw material list, quick restock & form
│   ├── suppliers/       # Vendor cards with linked material metrics & form
│   ├── storage/         # Cold rooms & warehouses with capacity bars & form
│   ├── production/      # Batch runs, yield tracking, quick complete & form
│   ├── products/        # SKU catalogue, margins, stock adjust & form
│   ├── boxes/           # Packaging inventory, usage counts, restock & form
│   ├── sales/           # Sales orders, dispatch actions, invoice link & form
│   ├── billing/         # Invoice list, printable Tax Invoice detail & form
│   ├── reports/         # 4-tab analytics console with CSV export
│   ├── settings/        # Defaults, preferences, Demo/Live switcher & reset
│   └── NotFound/        # 404 page
├── App.jsx              # Route definitions
├── index.css            # Single centralized design system (colors, fonts, glass)
└── main.jsx             # App entrypoint wrapped in AppProvider
```

---

## Local Development

```bash
# Install dependencies
npm install

# Start the development server (default: http://localhost:5173)
npm run dev

# Run ESLint
npm run lint

# Build for production
npm run build

# Preview the production build locally
npm run preview
```

---

## Data Storage & Limitations

- CreamStock stores all records client-side in browser **`localStorage`** under the `creamstock_` prefix (no backend server or authentication is included in this version).
- Clearing browser site data or switching browsers/devices will not carry over records—use **Reports → Export CSV** regularly if testing with real numbers in Live mode.
- Avoid entering sensitive personal or financial credentials into browser-only demo storage.
