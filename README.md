# Convert Cake OS · Client Health (UX/UI Sandbox — Mock Data)

Standalone frontend-only copy of **Client Health v2** powered by **100% synthetic mockup data** (zero real client data, zero real employee names, zero database or Docker required).

Designed so anyone on the team can edit colors, layout, typography, spacing, copy, or components locally and share edits back via Git or Zip — every component matches production 1-for-1 so changes merge straight into `client-health-v2/frontend/src/`.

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

## Where to Edit UX/UI

| What you want to change | File to edit |
|---|---|
| **Colors, brand blue, status pills, platform dots** | `src/config/theme.ts` and `src/index.css` |
| **Fonts, borders, radii, buttons, spacing** | `src/index.css` |
| **Top navigation bar & search** | `src/components/Header.tsx` |
| **Executive dashboard (Home)** | `src/views/OverviewView.tsx` |
| **Clients KPI table & card grid** | `src/views/ClientsView.tsx` |
| **Client Detail page (all 4 subtabs)** | `src/views/ClientDetailView.tsx` |
| **Hero KPI rolling chart** | `src/components/HeroKpiChart.tsx` |
| **Advertising Spend bar chart** | `src/components/SpendBarChart.tsx` |
| **Campaign › Ad Set › Ad slide-over drawer** | `src/components/CampaignDrawer.tsx` |
| **Audiences & Provinces tab** | `src/components/AudiencesProvincesPanel.tsx` |
| **Creatives matrix & cards tab** | `src/components/CreativesPanel.tsx` |
| **Messages & LeadCRM funnel tab** | `src/components/MessagesPanel.tsx` |
| **Complaints & Team Actions feed** | `src/views/ComplaintsView.tsx` |
| **Alerts center & Triage note modal** | `src/views/AlertsView.tsx` & `src/components/TriageModal.tsx` |
| **Data Directory tab** | `src/views/DataDirectoryView.tsx` |
| **Mockup sample data** | `src/mock/mockData.ts` |

---

## Notes for Sending Edits Back
- **Do not worry about breaking APIs**: `src/api.ts` reads from `src/mock/mockData.ts`, and all TypeScript types in `src/types.ts` match the production Rust backend identically.
- When you're happy with your UX/UI updates, commit and push your branch (or zip the folder without `node_modules/`) — we can drop your edited `src/config/`, `src/components/`, `src/views/`, and `src/index.css` straight into production!
