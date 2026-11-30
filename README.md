# Convert Cake · Client Health (UX/UI Prototype — Mock Data)

Standalone frontend-only copy of **Client Health v2** powered by **100% synthetic mockup data** (zero real client data, zero real employee names, zero database or Docker required).

Designed so anyone on the team can edit colors, layout, typography, spacing, copy, or components locally and push edits back — every component matches production 1-for-1 so changes merge straight into `client-health-v2/frontend/src/`.

---

## Quick Start (2 commands)

Requirements: **Node.js 18+** (or Node 22)

```bash
npm install
npm run dev
```

Open **http://localhost:5173** — every tab, chart, drawer, filter, and alert action works live in your browser!

To build a static preview bundle:

```bash
npm run build
npm run preview
```

---

## Current UX/UI Structure

- **Home (`Clients` — Ranked All-Clients List):** Opens straight to all clients ranked `Critical → Watch → On Track`, with brand marks, Thai alert reasons, live Slack reply status, 30D Main KPI, 4px red/yellow/green target pacing bar, **30D rolling KPI Trend line chart + dashed target line**, 30D spend, and team avatars. Includes `List | Board | By PM` switcher and 1-click Slack/PM/First-90D filters.
- **Overview (Tab #2):** Executive summary banner, 4 KPI cards, Portfolio Health donut, Risk Distribution by PM, Priority Accounts, and Latest Client Complaints.
- **Complaints & Actions (Tab #3):** Master-detail Slack complaints inbox, System Alerts triage (`Acknowledge`, `Snooze`, `Resolve`), and Weekly Ad Op Notes.
- **Team Load (Tab #4):** PM workload and risk balance table.
- **Client Detail (Click any client):** 2-column executive dossier with 7-day rolling Hero KPI chart, Ad Spend by Platform, Campaign › Ad Set › Ad drawer, Creatives, Audiences & Regions, Messages & CRM, plus a sticky right-hand rail for Complaints & Alerts.
- **Language pattern:** English headlines, navigation, labels, and status badges; natural Thai for details, descriptions, and alert reasons.

---

## Where to Edit UX/UI

| What you want to change | File to edit |
|---|---|
| **Colors, brand blue, status dots, neutrals** | `src/config/theme.ts` and `src/index.css` |
| **Fonts, borders, radii, buttons, spacing** | `src/index.css` |
| **Alert titles, Thai reasons & guidance** | `src/config/alertRules.ts` |
| **Left icon rail, top pill nav & search** | `src/components/WorkspaceShell.tsx` |
| **Home screen (All-Clients List / Board / By PM)** | `src/views/ClientsView.tsx` |
| **Executive Overview (KPI cards & charts)** | `src/views/OverviewView.tsx` |
| **Client Detail dossier (all 4 subtabs + sticky rail)** | `src/views/ClientDetailView.tsx` |
| **Complaints Inbox, Alerts & Ad Op Notes** | `src/views/ComplaintsActionsView.tsx` & `src/components/ComplaintCard.tsx` |
| **Team Load (PM Scorecard)** | `src/views/TeamLoadView.tsx` |
| **Shared pills, BrandMark, Avatars, Progress bars** | `src/components/StatusPill.tsx` |
| **Table 30D KPI sparkline + dashed Target line** | `src/components/Sparkline.tsx` |
| **Hero KPI rolling chart** | `src/components/HeroKpiChart.tsx` |
| **Ad Spend by Platform bar chart** | `src/components/SpendBarChart.tsx` |
| **Campaign › Ad Set › Ad slide-over drawer** | `src/components/CampaignDrawer.tsx` |
| **Audiences, Creatives & Messages tabs** | `src/components/AudiencesProvincesPanel.tsx`, `CreativesPanel.tsx`, `MessagesPanel.tsx` |
| **Triage modal (`Acknowledge / Snooze / Resolve`)** | `src/components/TriageModal.tsx` |
| **System & Data Health tab** | `src/views/DataDirectoryView.tsx` |
| **Mockup sample data** | `src/mock/mockData.ts` |

---

## Sending Edits Back
- `src/api.ts` reads from `src/mock/mockData.ts`, and `src/types.ts` matches the production Rust backend identically.
- Commit and push your branch (or send a PR) — any changes in `src/config/`, `src/components/`, `src/views/`, and `src/index.css` drop straight into production!
