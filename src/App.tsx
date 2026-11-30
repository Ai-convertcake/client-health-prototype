import React, { useCallback, useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { api } from './api';
import { CommandPalette } from './components/CommandPalette';
import { WorkspaceShell, type NavTab } from './components/WorkspaceShell';
import { INK, SURFACE } from './config/theme';
import type {
  AlertRow,
  ClientDetailResponse,
  ClientListItem,
  ComplaintsFeedResponse,
  CoverageResponse,
  DataDirectoryResponse,
  OverviewResponse,
} from './types';
import { fmtShortDate } from './utils/format';
import { ClientDetailView } from './views/ClientDetailView';
import { ClientsView } from './views/ClientsView';
import { ComplaintsActionsView, type ActionsSubTab } from './views/ComplaintsActionsView';
import { DataDirectoryView } from './views/DataDirectoryView';
import { OverviewView } from './views/OverviewView';
import { TeamLoadView } from './views/TeamLoadView';

function parseHashRoute(): { tab: NavTab; client: string | null } {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { tab: 'clients', client: null };
  if (raw.startsWith('client/')) {
    return { tab: 'clients', client: decodeURIComponent(raw.slice(7)) };
  }
  const valid: NavTab[] = ['clients', 'overview', 'complaints', 'team', 'system'];
  if (valid.includes(raw as NavTab)) {
    return { tab: raw as NavTab, client: null };
  }
  return { tab: 'clients', client: null };
}

export const App: React.FC = () => {
  const initialRoute = parseHashRoute();
  const [tab, setTab] = useState<NavTab>(initialRoute.tab);
  const [selectedClient, setSelectedClient] = useState<string | null>(initialRoute.client);
  const [commandOpen, setCommandOpen] = useState(false);

  // Client filters
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | 'red' | 'yellow' | 'green'>('all');
  const [pmFilter, setPmFilter] = useState('all');
  const [first90Only, setFirst90Only] = useState(false);

  // Complaints & Alerts state
  const [actionsSubTab, setActionsSubTab] = useState<ActionsSubTab>('complaints');
  const [awaitingOnlyInit, setAwaitingOnlyInit] = useState(false);
  const [alertStatusTab, setAlertStatusTab] = useState<'active' | 'open' | 'snoozed' | 'resolved'>('active');
  const [alertCatFilter, setAlertCatFilter] = useState('all');

  const [actor, setActor] = useState(() => localStorage.getItem('cc_actor') || 'CEO');

  // Data caches
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [clients, setClients] = useState<ClientListItem[] | null>(null);
  const [complaints, setComplaints] = useState<ComplaintsFeedResponse | null>(null);
  const [clientDetail, setClientDetail] = useState<ClientDetailResponse | null>(null);
  const [alerts, setAlerts] = useState<AlertRow[] | null>(null);
  const [coverage, setCoverage] = useState<CoverageResponse | null>(null);
  const [directory, setDirectory] = useState<DataDirectoryResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleActorChange = (next: string) => {
    setActor(next);
    localStorage.setItem('cc_actor', next);
  };

  const loadOverview = useCallback(async () => {
    const data = await api.getOverview();
    setOverview(data);
  }, []);

  const loadClients = useCallback(async () => {
    const data = await api.listClients();
    setClients(data);
  }, []);

  const loadComplaints = useCallback(async () => {
    const data = await api.getComplaints(30);
    setComplaints(data);
  }, []);

  const loadAlerts = useCallback(async (st: string) => {
    const data = await api.listAlerts({ status: st });
    setAlerts(data);
  }, []);

  const loadClientDetail = useCallback(async (clientName: string) => {
    const data = await api.getClientDetail(clientName);
    setClientDetail(data);
  }, []);

  const loadSystemData = useCallback(async () => {
    const [dir, cov] = await Promise.all([api.getDataDirectory(), api.getCoverage()]);
    setDirectory(dir);
    setCoverage(cov);
  }, []);

  // Boot: load Overview + Clients + Complaints together so Overview shows live complaints immediately
  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([loadOverview(), loadClients(), loadComplaints().catch(() => {})])
      .catch((e) => setError(String(e.message || e)))
      .finally(() => setLoading(false));
  }, [loadOverview, loadClients, loadComplaints]);

  // On-demand loaders
  useEffect(() => {
    setError(null);
    if (selectedClient) {
      setLoading(true);
      loadClientDetail(selectedClient)
        .catch((e) => setError(String(e.message || e)))
        .finally(() => setLoading(false));
      return;
    }
    if (tab === 'complaints') {
      loadAlerts(alertStatusTab).catch((e) => setError(String(e.message || e)));
    } else if (tab === 'system' && !directory) {
      setLoading(true);
      loadSystemData()
        .catch((e) => setError(String(e.message || e)))
        .finally(() => setLoading(false));
    }
  }, [tab, selectedClient, alertStatusTab, directory, loadAlerts, loadClientDetail, loadSystemData]);

  useEffect(() => {
    const onHash = () => {
      const next = parseHashRoute();
      setTab(next.tab);
      setSelectedClient(next.client);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const openClient = (clientName: string) => {
    setSelectedClient(clientName);
    setClientDetail(null);
    setTab('clients');
    window.history.replaceState(null, '', `#client/${encodeURIComponent(clientName)}`);
    window.scrollTo(0, 0);
  };

  const selectTab = (next: NavTab) => {
    setSelectedClient(null);
    setAwaitingOnlyInit(false);
    setTab(next);
    window.history.replaceState(null, '', `#${next}`);
    window.scrollTo(0, 0);
  };

  const handleQuickFilterPm = (pm: string) => {
    setSelectedClient(null);
    setPmFilter(pm);
    setRiskFilter('all');
    setFirst90Only(false);
    setTab('clients');
    window.scrollTo(0, 0);
  };

  const refreshAfterMutation = () => {
    loadOverview().catch(() => {});
    loadClients().catch(() => {});
    loadComplaints().catch(() => {});
    if (selectedClient) loadClientDetail(selectedClient).catch(() => {});
    if (tab === 'complaints') loadAlerts(alertStatusTab).catch(() => {});
  };

  return (
    <>
      <Toaster position="bottom-right" richColors closeButton />

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        clients={clients ?? []}
        onOpenClient={openClient}
        onSelectTab={selectTab}
      />

      <WorkspaceShell
        activeTab={tab}
        onSelectTab={selectTab}
        awaitingReplyCount={complaints?.awaiting_reply_count ?? 0}
        unackedAlerts={overview?.total_unacked_alerts ?? 0}
        pmList={overview?.pm_scorecard ?? []}
        activePmFilter={pmFilter}
        onQuickFilterPm={handleQuickFilterPm}
        onOpenCommand={() => setCommandOpen(true)}
        actor={actor}
        onActorChange={handleActorChange}
        asOfDate={overview?.as_of_date}
      >
        {error && (
          <div
            style={{
              marginBottom: 20,
              padding: '14px 18px',
              borderRadius: 12,
              background: '#FEF2F2',
              color: '#C42B30',
              fontSize: 13.5,
            }}
          >
            <strong>Unable to load data:</strong> {error}
          </div>
        )}

        {loading && !selectedClient && !overview && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div className="cc-skeleton" style={{ height: 84 }} />
            <div className="grid-4">
              <div className="cc-skeleton" style={{ height: 128 }} />
              <div className="cc-skeleton" style={{ height: 128 }} />
              <div className="cc-skeleton" style={{ height: 128 }} />
              <div className="cc-skeleton" style={{ height: 128 }} />
            </div>
            <div className="grid-2">
              <div className="cc-skeleton" style={{ height: 300 }} />
              <div className="cc-skeleton" style={{ height: 300 }} />
            </div>
          </div>
        )}

        {selectedClient ? (
          clientDetail ? (
            <ClientDetailView
              detail={clientDetail}
              actor={actor}
              onBack={() => {
                setSelectedClient(null);
                window.history.replaceState(null, '', '#clients');
                window.scrollTo(0, 0);
              }}
              onRefresh={refreshAfterMutation}
            />
          ) : (
            <div style={{ display: 'grid', gap: 20 }}>
              <div className="cc-skeleton" style={{ height: 72 }} />
              <div className="grid-dossier">
                <div className="cc-skeleton" style={{ height: 420 }} />
                <div className="cc-skeleton" style={{ height: 420 }} />
              </div>
            </div>
          )
        ) : tab === 'overview' && overview ? (
          <OverviewView
            data={overview}
            clients={clients}
            complaints={complaints}
            actor={actor}
            onOpenClient={openClient}
            onFilterByPm={handleQuickFilterPm}
            onFilterByRisk={(risk) => {
              setRiskFilter(risk);
              setPmFilter('all');
              setFirst90Only(false);
              setTab('clients');
              window.scrollTo(0, 0);
            }}
            onFilterFirst90={() => {
              setRiskFilter('all');
              setPmFilter('all');
              setFirst90Only(true);
              setTab('clients');
              window.scrollTo(0, 0);
            }}
            onGoComplaints={(sub, awaitingOnly) => {
              setActionsSubTab(sub ?? 'complaints');
              setAwaitingOnlyInit(!!awaitingOnly);
              setTab('complaints');
              window.scrollTo(0, 0);
            }}
            onGoTeam={() => selectTab('team')}
          />
        ) : tab === 'clients' ? (
          clients ? (
            <ClientsView
              clients={clients}
              complaints={complaints}
              asOfDate={overview?.as_of_date}
              riskFilter={riskFilter}
              onRiskFilterChange={setRiskFilter}
              pmFilter={pmFilter}
              onPmFilterChange={setPmFilter}
              first90Only={first90Only}
              onFirst90Change={setFirst90Only}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenClient={openClient}
            />
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              <div className="cc-skeleton" style={{ height: 52 }} />
              <div className="cc-skeleton" style={{ height: 460 }} />
            </div>
          )
        ) : tab === 'complaints' ? (
          <ComplaintsActionsView
            initialSubTab={actionsSubTab}
            initialAwaitingOnly={awaitingOnlyInit}
            clients={clients}
            alerts={alerts}
            alertStatusTab={alertStatusTab}
            onAlertStatusTabChange={setAlertStatusTab}
            alertCategoryFilter={alertCatFilter}
            onAlertCategoryFilterChange={setAlertCatFilter}
            actor={actor}
            onOpenClient={openClient}
            onRefresh={refreshAfterMutation}
          />
        ) : tab === 'team' && overview ? (
          <TeamLoadView
            scorecard={overview.pm_scorecard}
            onSelectPm={handleQuickFilterPm}
          />
        ) : tab === 'system' ? (
          <DataDirectoryView directory={directory} coverage={coverage} />
        ) : null}

        <footer
          style={{
            marginTop: 48,
            paddingTop: 18,
            borderTop: `1px solid ${SURFACE.divider}`,
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            fontSize: 12,
            color: INK.subtle,
          }}
        >
          <span>Convert Cake · Client Health</span>
          <span>
            {overview?.as_of_date
              ? `Data synced ${fmtShortDate(overview.as_of_date)} · Internal executive workspace`
              : 'Connecting to live data…'}
          </span>
        </footer>
      </WorkspaceShell>
    </>
  );
};
