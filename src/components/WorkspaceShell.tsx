import React from 'react';
import {
  Activity,
  LayoutDashboard,
  MessageSquareWarning,
  Search,
  Server,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { BRAND, INK, SURFACE } from '../config/theme';
import type { PmScorecardRow } from '../types';
import { AvatarBadge } from './StatusPill';

export type NavTab = 'overview' | 'clients' | 'complaints' | 'team' | 'system';

interface WorkspaceShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  awaitingReplyCount: number;
  unackedAlerts: number;
  pmList: PmScorecardRow[];
  activePmFilter: string;
  onQuickFilterPm: (pm: string) => void;
  onOpenCommand: () => void;
  actor: string;
  onActorChange: (actor: string) => void;
  asOfDate?: string;
  children: React.ReactNode;
}

const PRIMARY_NAV: { id: NavTab; label: string; icon: LucideIcon }[] = [
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'complaints', label: 'Complaints & Actions', icon: MessageSquareWarning },
  { id: 'team', label: 'Team Load', icon: Activity },
];

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  activeTab,
  onSelectTab,
  awaitingReplyCount,
  unackedAlerts,
  pmList,
  activePmFilter,
  onQuickFilterPm,
  onOpenCommand,
  actor,
  onActorChange,
  children,
}) => {
  const attentionBadge = awaitingReplyCount > 0 ? awaitingReplyCount : unackedAlerts;
  const topPms = pmList.filter((p) => p.pm !== 'Unassigned').slice(0, 5);

  return (
    <div className="ws-root">
      {/* Slim Left Icon Rail (Noteflow-inspired) */}
      <aside className="ws-rail" aria-label="Primary navigation">
        <button
          type="button"
          onClick={() => onSelectTab('clients')}
          title="Convert Cake · Client Health"
          style={{
            width: 38,
            height: 38,
            borderRadius: 11,
            border: 0,
            background: BRAND.primary,
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: 13,
            letterSpacing: '-0.03em',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 24,
          }}
        >
          CC
        </button>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className="ws-rail-btn"
                data-active={active}
                onClick={() => onSelectTab(item.id)}
                title={item.label}
                aria-label={item.label}
              >
                <Icon size={18} strokeWidth={1.85} />
                {item.id === 'complaints' && attentionBadge > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 6,
                      right: 6,
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: '#E5484D',
                      border: `1.5px solid ${active ? '#0F172A' : '#FFFFFF'}`,
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Quiet Dev / Ops System Health tucked at bottom of rail */}
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            className="ws-rail-btn"
            data-active={activeTab === 'system'}
            onClick={() => onSelectTab('system')}
            title="System & Data Health (Dev / Ops)"
            aria-label="System & Data Health"
          >
            <Server size={17} strokeWidth={1.8} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="ws-content">
        {/* Sticky Airy Top Bar */}
        <header className="ws-topbar">
          {/* Left: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('clients')}
            style={{
              border: 0,
              background: 'none',
              padding: 0,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              color: INK.primary,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ fontWeight: 700, fontSize: 15, letterSpacing: '-0.02em' }}>
              Convert Cake
            </span>
            <span style={{ color: INK.faint, fontWeight: 400 }}>/</span>
            <span style={{ fontWeight: 500, fontSize: 14, color: INK.muted }}>
              Client Health
            </span>
          </button>

          {/* Center: Clean Floating Pill Navigation */}
          <nav className="ws-pill-nav ws-desktop-only" aria-label="Workspace sections">
            {PRIMARY_NAV.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-active={active}
                  onClick={() => onSelectTab(item.id)}
                >
                  <span>{item.label}</span>
                  {item.id === 'complaints' && attentionBadge > 0 && (
                    <span
                      style={{
                        minWidth: 20,
                        height: 20,
                        padding: '0 6px',
                        borderRadius: 999,
                        background: active ? 'rgba(255,255,255,0.2)' : '#FEF2F2',
                        color: active ? '#FFFFFF' : '#C42B30',
                        fontSize: 11.5,
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {attentionBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: PM Quick-Filter Avatars + ⌘K Search + Role Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {topPms.length > 0 && (
              <div
                className="ws-desktop-only"
                title="Click a PM to filter their clients"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: SURFACE.cardBg,
                  padding: '4px 10px 4px 6px',
                  borderRadius: 999,
                  boxShadow: 'var(--shadow-xs)',
                  gap: 6,
                }}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                  {topPms.map((p, idx) => {
                    const isSelected = activeTab === 'clients' && activePmFilter === p.pm;
                    return (
                      <button
                        key={p.pm}
                        type="button"
                        onClick={() => onQuickFilterPm(p.pm)}
                        title={`Filter clients by PM ${p.pm} (${p.red_count} critical)`}
                        style={{
                          border: 0,
                          background: 'none',
                          padding: 0,
                          marginLeft: idx === 0 ? 0 : -6,
                          cursor: 'pointer',
                          borderRadius: '50%',
                          outline: isSelected ? `2px solid ${BRAND.primary}` : 'none',
                          outlineOffset: 1,
                        }}
                      >
                        <AvatarBadge name={p.pm} size={26} />
                      </button>
                    );
                  })}
                </div>
                {pmList.length > topPms.length && (
                  <button
                    type="button"
                    onClick={() => onSelectTab('team')}
                    style={{
                      border: 0,
                      background: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 600,
                      color: INK.muted,
                    }}
                  >
                    +{pmList.length - topPms.length}
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onOpenCommand}
              title="Search clients or jump anywhere (⌘K)"
              style={{
                height: 36,
                padding: '0 12px',
                borderRadius: 999,
                border: 0,
                background: SURFACE.cardBg,
                boxShadow: 'var(--shadow-xs)',
                color: INK.muted,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
              }}
            >
              <Search size={14} strokeWidth={1.9} />
              <span className="ws-desktop-only">Search clients…</span>
              <kbd
                className="cc-mono ws-desktop-only"
                style={{
                  fontSize: 11,
                  color: INK.subtle,
                  background: SURFACE.mutedBg,
                  borderRadius: 5,
                  padding: '1px 5px',
                }}
              >
                ⌘K
              </kbd>
            </button>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: SURFACE.cardBg,
                padding: '3px 10px 3px 4px',
                borderRadius: 999,
                boxShadow: 'var(--shadow-xs)',
              }}
            >
              <AvatarBadge name={actor} size={28} title={`Acting as ${actor}`} />
              <select
                value={actor}
                onChange={(e) => onActorChange(e.target.value)}
                aria-label="Acting role"
                title="Role recorded when acknowledging or resolving alerts"
                style={{
                  border: 0,
                  background: 'transparent',
                  color: INK.primary,
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  outline: 'none',
                  paddingRight: 2,
                }}
              >
                <option value="CEO">CEO</option>
                <option value="Head of Media">Head of Media</option>
                <option value="PM">PM</option>
                <option value="Ad Ops">Ad Ops</option>
              </select>
            </div>
          </div>
        </header>

        <main className="ws-main">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="ws-mobile-nav" aria-label="Mobile navigation">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              style={{
                border: 0,
                background: 'none',
                color: active ? BRAND.primary : INK.muted,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
                fontSize: 11,
                fontWeight: active ? 600 : 500,
                cursor: 'pointer',
              }}
            >
              <Icon size={18} strokeWidth={1.9} />
              <span>{item.id === 'complaints' ? 'Actions' : item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
