import React from 'react';
import { BRAND, INK, SURFACE } from '../config/theme';
import { initialsOf } from '../utils/format';

export type NavTab = 'overview' | 'clients' | 'complaints' | 'alerts' | 'directory';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  unackedAlerts: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  actor: string;
  onActorChange: (actor: string) => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'overview', label: 'Executive' },
  { id: 'clients', label: 'Clients' },
  { id: 'complaints', label: 'Complaints & Actions' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'directory', label: 'Data Directory' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  unackedAlerts,
  searchQuery,
  onSearchChange,
  actor,
  onActorChange,
}) => {
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        background: SURFACE.cardBg,
        borderBottom: `1px solid ${SURFACE.headerBorder}`,
      }}
    >
      <div
        style={{
          padding: '0 20px',
          height: 56,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
        }}
      >
        {/* Brand mark matching Convert Cake OS */}
        <button
          onClick={() => onSelectTab('overview')}
          title={`${BRAND.companyName} ${BRAND.badge} · ${BRAND.productTitle}`}
          style={{
            flex: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            border: 0,
            background: 'none',
            padding: 0,
            cursor: 'pointer',
            color: INK.primary,
            whiteSpace: 'nowrap',
          }}
        >
          <span
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              background: BRAND.primary,
              color: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 12,
              letterSpacing: '-0.4px',
            }}
          >
            CC
          </span>
          <span style={{ fontWeight: 650, fontSize: 14, letterSpacing: '-0.2px' }}>
            {BRAND.companyName}
          </span>
          <span
            style={{
              fontSize: 10,
              fontWeight: 650,
              color: BRAND.primary,
              background: BRAND.primarySoft,
              padding: '1px 5px',
              borderRadius: 4,
            }}
          >
            {BRAND.badge}
          </span>
        </button>

        {/* Primary Navigation */}
        <nav
          style={{
            display: 'flex',
            flexWrap: 'nowrap',
            gap: 2,
            flex: '1 1 auto',
            minWidth: 0,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const showBadge = item.id === 'alerts' && unackedAlerts > 0;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                style={{
                  border: 0,
                  background: active ? BRAND.primarySoft : 'transparent',
                  color: active ? BRAND.primary : INK.secondary,
                  fontWeight: active ? 600 : 500,
                  padding: '6px 11px',
                  borderRadius: 7,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  fontSize: 13.5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  flex: 'none',
                }}
              >
                {item.label}
                {showBadge && (
                  <span
                    style={{
                      minWidth: 18,
                      height: 18,
                      padding: '0 5px',
                      borderRadius: 9,
                      background: '#CC0000',
                      color: '#fff',
                      fontSize: 11,
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {unackedAlerts}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Global Client Search */}
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            height: 34,
            padding: '0 12px',
            border: `1px solid ${SURFACE.headerBorder}`,
            borderRadius: 8,
            background: SURFACE.pageBg,
            flex: '0 1 210px',
            minWidth: 130,
            color: INK.muted,
          }}
        >
          <span
            style={{
              width: 11,
              height: 11,
              border: `1.6px solid ${INK.subtle}`,
              borderRadius: '50%',
              flex: 'none',
            }}
          />
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Find a client…"
            style={{
              border: 0,
              outline: 0,
              background: 'transparent',
              width: '100%',
              color: INK.primary,
              fontSize: 13,
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              style={{
                border: 0,
                background: 'none',
                color: INK.subtle,
                cursor: 'pointer',
                padding: 0,
                fontSize: 14,
                lineHeight: 1,
              }}
            >
              ×
            </button>
          )}
        </label>

        {/* Actor Selector (used for alert acknowledgement audit trail) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 'none' }}>
          <select
            value={actor}
            onChange={(e) => onActorChange(e.target.value)}
            title="Signed in as (recorded on alert actions)"
            style={{
              height: 30,
              border: `1px solid ${SURFACE.border}`,
              borderRadius: 7,
              background: SURFACE.cardBg,
              color: INK.secondary,
              fontSize: 12,
              padding: '0 8px',
              cursor: 'pointer',
            }}
          >
            <option value="CEO">CEO</option>
            <option value="Head of Media">Head of Media</option>
            <option value="PM">PM</option>
            <option value="Ad Ops">Ad Ops</option>
          </select>
          <span
            title={`Acting as ${actor}`}
            style={{
              flex: 'none',
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: BRAND.primarySoft,
              color: BRAND.primary,
              fontWeight: 600,
              fontSize: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {initialsOf(actor)}
          </span>
        </div>
      </div>
    </header>
  );
};
