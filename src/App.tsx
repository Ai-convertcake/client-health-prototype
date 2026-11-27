import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { Header, type NavTab } from './components/Header';
import { INK, SURFACE } from './config/theme';
import type {
  AlertRow,
  ClientDetailResponse,
  ClientListItem,
  CoverageResponse,
  DataDirectoryResponse,
  OverviewResponse,
} from './types';
import { fmtShortDate } from './utils/format';
import { AlertsView } from './views/AlertsView';
import { ClientDetailView } from './views/ClientDetailView';
import { ClientsView } from './views/ClientsView';
import { ComplaintsView } from './views/ComplaintsView';
import { DataDirectoryView } from './views/DataDirectoryView';
import { OverviewView } from './views/OverviewView';

export const App: React.FC = () => {
  const [tab, setTab] = useState<NavTab>('overview');
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | 'red' | 'yellow' | 'green'>('all');
  const [pmFilter, setPmFilter] = useState('all');
  const [alertStatusTab, setAlertStatusTab] = useState<'active' | 'open' | 'snoozed' | 'resolved'>('active');
  const [alertCatFilter, setAlertCatFilter] = useState('all');
  const [actor, setActor] = useState(() => localStorage.getItem('cc_actor') || 'CEO');

  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [clients, setClients] = useState<ClientListItem[] | null>(null);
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

  const loadAlerts = useCallback(async (st: string) => {
    const data = await api.listAlerts({ status: st });
    setAlerts(data);
  }, []);

  const loadClientDetail = useCallback(async (clientName: string) => {
    const data = await api.getClientDetail(clientName);
    setClientDetail(data);
  }, []);

  const loadDirectory = useCallback(async () => {
    const [dir, cov] = await Promise.all([api.getDataDirectory(), api.getCoverage()]);
    setDirectory(dir);
    setCoverage(cov);
  }, []);

  // Initial load for Overview (also powers header badge count)
  useEffect(() => {
    setLoading(true);
    setError(null);
    loadOverview()
      .catch((e) => setError(String(e.message || e)))
      .finally(() => setLoading(false));
  }, [loadOverview]);

  // Load tab data on demand
  useEffect(() => {
    setError(null);
    if (selectedClient) {
      setLoading(true);
      loadClientDetail(selectedClient)
        .catch((e) => setError(String(e.message || e)))
        .finally(() => setLoading(false));
      return;
    }
    if (tab === 'clients' && !clients) {
      setLoading(true);
      loadClients()
        .catch((e) => setError(String(e.message || e)))
        .finally(() => setLoading(false));
    } else if (tab === 'alerts') {
      setLoading(true);
      loadAlerts(alertStatusTab)
        .catch((e) => setError(String(e.message || e)))
        .finally(() => setLoading(false));
    } else if (tab === 'directory' && !directory) {
      setLoading(true);
      loadDirectory()
        .catch((e) => setError(String(e.message || e)))
        .finally(() => setLoading(false));
    }
  }, [tab, selectedClient, alertStatusTab, clients, directory, loadClients, loadAlerts, loadClientDetail, loadDirectory]);

  const openClient = (clientName: string) => {
    setSelectedClient(clientName);
    setClientDetail(null);
    setTab('clients');
    window.scrollTo(0, 0);
  };

  const selectTab = (next: NavTab) => {
    setSelectedClient(null);
    setTab(next);
    window.scrollTo(0, 0);
  };

  const handleGlobalSearch = (q: string) => {
    setSearchQuery(q);
    if (q.trim() && (tab !== 'clients' || selectedClient)) {
      setSelectedClient(null);
      setTab('clients');
    }
  };

  const refreshAfterMutation = () => {
    loadOverview().catch(() => {});
    if (selectedClient) loadClientDetail(selectedClient).catch(() => {});
    if (tab === 'alerts') loadAlerts(alertStatusTab).catch(() => {});
    if (clients) loadClients().catch(() => {});
  };

  const pageTitle = selectedClient
    ? null
    : tab === 'overview'
      ? 'Executive'
      : tab === 'clients'
        ? 'Clients'
        : tab === 'complaints'
          ? 'Complaints & Team Actions'
          : tab === 'alerts'
            ? 'Alerts'
            : 'Data Directory';

  return (
    <div className="cc-shell">
      <Header
        activeTab={tab}
        onSelectTab={selectTab}
        unackedAlerts={overview?.total_unacked_alerts ?? 0}
        searchQuery={searchQuery}
        onSearchChange={handleGlobalSearch}
        actor={actor}
        onActorChange={handleActorChange}
      />

      <main className="cc-main">
        {pageTitle && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
              marginBottom: 20,
            }}
          >
            <h1 style={{ margin: 0, fontSize: 26, letterSpacing: '-0.8px', fontWeight: 620, lineHeight: 1.2 }}>
              {pageTitle}
            </h1>
            <span style={{ color: INK.muted, fontSize: 13 }}>
              {overview?.as_of_date
                ? `Data as of ${fmtShortDate(overview.as_of_date)} · Demo Mockup Data (UX Sandbox)`
                : 'Loading demo data…'}
            </span>
          </div>
        )}

        {error && (
          <div
            style={{
              marginBottom: 18,
              padding: '12px 16px',
              borderRadius: 10,
              background: '#FDECEC',
              border: '1px solid #f3d6d6',
              color: '#B00000',
              fontSize: 13.5,
            }}
          >
            <strong>Error:</strong> {error}
          </div>
        )}

        {loading && !selectedClient && !overview && (
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="cc-skeleton" style={{ height: 100 }} />
            <div className="cc-skeleton" style={{ height: 260 }} />
          </div>
        )}

        {selectedClient ? (
          clientDetail ? (
            <ClientDetailView
              detail={clientDetail}
              actor={actor}
              onBack={() => {
                setSelectedClient(null);
                window.scrollTo(0, 0);
              }}
              onRefresh={refreshAfterMutation}
            />
          ) : (
            <div style={{ display: 'grid', gap: 16, maxWidth: 1120 }}>
              <div className="cc-skeleton" style={{ height: 56 }} />
              <div className="cc-skeleton" style={{ height: 340 }} />
              <div className="cc-skeleton" style={{ height: 300 }} />
            </div>
          )
        ) : tab === 'overview' && overview ? (
          <OverviewView
            data={overview}
            onOpenClient={openClient}
            onFilterByPm={(pm) => {
              setPmFilter(pm);
              setRiskFilter('all');
              setTab('clients');
              window.scrollTo(0, 0);
            }}
            onFilterByRisk={(risk) => {
              setRiskFilter(risk);
              setPmFilter('all');
              setTab('clients');
              window.scrollTo(0, 0);
            }}
            onGoAlerts={(cat) => {
              setAlertCatFilter(cat || 'all');
              setTab('alerts');
              window.scrollTo(0, 0);
            }}
            onGoDirectory={() => selectTab('directory')}
          />
        ) : tab === 'clients' ? (
          clients ? (
            <ClientsView
              clients={clients}
              riskFilter={riskFilter}
              onRiskFilterChange={setRiskFilter}
              pmFilter={pmFilter}
              onPmFilterChange={setPmFilter}
              searchQuery={searchQuery}
              onOpenClient={openClient}
            />
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              <div className="cc-skeleton" style={{ height: 42 }} />
              <div className="cc-skeleton" style={{ height: 420 }} />
            </div>
          )
        ) : tab === 'complaints' ? (
          <ComplaintsView onOpenClient={openClient} />
        ) : tab === 'alerts' ? (
          alerts ? (
            <AlertsView
              alerts={alerts}
              statusTab={alertStatusTab}
              onStatusTabChange={setAlertStatusTab}
              categoryFilter={alertCatFilter}
              onCategoryFilterChange={setAlertCatFilter}
              actor={actor}
              onOpenClient={openClient}
              onRefresh={refreshAfterMutation}
            />
          ) : (
            <div className="cc-skeleton" style={{ height: 380 }} />
          )
        ) : tab === 'directory' ? (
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
            color: INK.muted,
          }}
        >
          <span>Convert Cake OS · Client Health (UX/UI Sandbox)</span>
          <span>100% Synthetic Mock Data · Edit src/config/theme.ts, src/components/, or src/views/</span>
        </footer>
      </main>
    </div>
  );
};
