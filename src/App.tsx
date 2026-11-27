import React, { useCallback, useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { api } from './api';
import { CommandPalette } from './components/CommandPalette';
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
import { CasesView, type CasesSubTab } from './views/CasesView';
import { ClientDetailView } from './views/ClientDetailView';
import { ClientsView } from './views/ClientsView';
import { DataDirectoryView } from './views/DataDirectoryView';
import { OverviewView } from './views/OverviewView';

export const App: React.FC = () => {
  const [tab, setTab] = useState<NavTab>('overview');
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | 'red' | 'yellow' | 'green'>('all');
  const [pmFilter, setPmFilter] = useState('all');

  // Cases subtab & alert filters
  const [casesSubTab, setCasesSubTab] = useState<CasesSubTab>('complaints');
  const [alertStatusTab, setAlertStatusTab] = useState<'active' | 'open' | 'snoozed' | 'resolved'>('active');
  const [alertCatFilter, setAlertCatFilter] = useState('all');

  const [actor, setActor] = useState(() => localStorage.getItem('cc_actor') || 'CEO');

  // Data caches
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

  // Preload Overview + Clients so ⌘K search and MoM spend comparison work immediately
  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([loadOverview(), loadClients()])
      .catch((e) => setError(String(e.message || e)))
      .finally(() => setLoading(false));
  }, [loadOverview, loadClients]);

  // Load tab-specific data on demand
  useEffect(() => {
    setError(null);
    if (selectedClient) {
      setLoading(true);
      loadClientDetail(selectedClient)
        .catch((e) => setError(String(e.message || e)))
        .finally(() => setLoading(false));
      return;
    }
    if (tab === 'cases') {
      loadAlerts(alertStatusTab).catch((e) => setError(String(e.message || e)));
    } else if (tab === 'directory' && !directory) {
      setLoading(true);
      loadDirectory()
        .catch((e) => setError(String(e.message || e)))
        .finally(() => setLoading(false));
    }
  }, [tab, selectedClient, alertStatusTab, directory, loadAlerts, loadClientDetail, loadDirectory]);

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

  const refreshAfterMutation = () => {
    loadOverview().catch(() => {});
    loadClients().catch(() => {});
    if (selectedClient) loadClientDetail(selectedClient).catch(() => {});
    if (tab === 'cases') loadAlerts(alertStatusTab).catch(() => {});
  };

  return (
    <div className="cc-shell">
      <Toaster position="bottom-right" richColors closeButton />

      <Header
        activeTab={tab}
        onSelectTab={selectTab}
        unackedAlerts={overview?.total_unacked_alerts ?? 0}
        onOpenCommand={() => setCommandOpen(true)}
        actor={actor}
        onActorChange={handleActorChange}
      />

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        clients={clients ?? []}
        onOpenClient={openClient}
        onSelectTab={selectTab}
      />

      <main className="cc-main">
        {error && (
          <div
            style={{
              marginBottom: 20,
              padding: '14px 18px',
              borderRadius: 12,
              background: '#FDF2F2',
              color: '#C83A40',
              fontSize: 13.5,
            }}
          >
            <strong>เกิดข้อผิดพลาด:</strong> {error}
          </div>
        )}

        {loading && !selectedClient && !overview && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div className="cc-skeleton" style={{ height: 320 }} />
            <div className="cc-skeleton" style={{ height: 280 }} />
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
            <div style={{ display: 'grid', gap: 18 }}>
              <div className="cc-skeleton" style={{ height: 64 }} />
              <div className="cc-skeleton" style={{ height: 360 }} />
              <div className="cc-skeleton" style={{ height: 320 }} />
            </div>
          )
        ) : tab === 'overview' && overview ? (
          <OverviewView
            data={overview}
            clients={clients}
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
            onGoCases={(sub, cat) => {
              setCasesSubTab(sub ?? 'complaints');
              if (cat) setAlertCatFilter(cat);
              setTab('cases');
              window.scrollTo(0, 0);
            }}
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
              onSearchChange={setSearchQuery}
              onOpenClient={openClient}
            />
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="cc-skeleton" style={{ height: 48 }} />
              <div className="cc-skeleton" style={{ height: 420 }} />
            </div>
          )
        ) : tab === 'cases' ? (
          <CasesView
            initialSubTab={casesSubTab}
            alerts={alerts}
            alertStatusTab={alertStatusTab}
            onAlertStatusTabChange={setAlertStatusTab}
            alertCategoryFilter={alertCatFilter}
            onAlertCategoryFilterChange={setAlertCatFilter}
            actor={actor}
            onOpenClient={openClient}
            onRefresh={refreshAfterMutation}
          />
        ) : tab === 'directory' ? (
          <DataDirectoryView directory={directory} coverage={coverage} />
        ) : null}

        <footer
          style={{
            marginTop: 56,
            paddingTop: 20,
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
            {overview?.as_of_date ? `อัปเดตล่าสุด ${fmtShortDate(overview.as_of_date)}` : 'กำลังเชื่อมต่อข้อมูล…'}
          </span>
        </footer>
      </main>
    </div>
  );
};
