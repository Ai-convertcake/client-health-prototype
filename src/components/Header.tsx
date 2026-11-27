import React from 'react';
import { Bell, Database, Search } from 'lucide-react';
import { BRAND, INK, SURFACE } from '../config/theme';
import { initialsOf } from '../utils/format';

export type NavTab = 'overview' | 'clients' | 'cases' | 'directory';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  unackedAlerts: number;
  onOpenCommand: () => void;
  actor: string;
  onActorChange: (actor: string) => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'overview', label: 'ภาพรวม' },
  { id: 'clients', label: 'ลูกค้า' },
  { id: 'cases', label: 'เคสและคอมเมนต์' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  unackedAlerts,
  onOpenCommand,
  actor,
  onActorChange,
}) => {
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 30,
        background: 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(10px)',
        borderBottom: `1px solid ${SURFACE.divider}`,
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: '0 auto',
          padding: '0 28px',
          height: 60,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        {/* Left: Minimal Brand + 3 Clean Navigation Items */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 28, minWidth: 0 }}>
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 9,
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
                width: 28,
                height: 28,
                borderRadius: 8,
                background: BRAND.primary,
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 12,
                letterSpacing: '-0.03em',
                flexShrink: 0,
              }}
            >
              CC
            </span>
            <span style={{ fontWeight: 700, fontSize: 15, letterSpacing: '-0.02em' }}>
              Client Health
            </span>
          </button>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  style={{
                    border: 0,
                    background: active ? BRAND.primarySoft : 'transparent',
                    color: active ? BRAND.primary : INK.muted,
                    fontWeight: active ? 600 : 500,
                    padding: '7px 13px',
                    borderRadius: 9,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    fontSize: 13.5,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    transition: 'all 140ms ease-out',
                  }}
                >
                  {item.label}
                  {item.id === 'cases' && unackedAlerts > 0 && (
                    <span
                      style={{
                        minWidth: 19,
                        height: 19,
                        padding: '0 6px',
                        borderRadius: 999,
                        background: '#EB6367',
                        color: '#FFFFFF',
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
        </div>

        {/* Right: ⌘K Search Trigger + Quiet Data Directory Icon + User */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <button
            type="button"
            onClick={onOpenCommand}
            title="ค้นหาลูกค้าหรือเมนู (⌘K)"
            style={{
              height: 36,
              padding: '0 12px',
              borderRadius: 10,
              border: `1px solid ${SURFACE.border}`,
              background: SURFACE.subtleBg,
              color: INK.muted,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              minWidth: 180,
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Search size={14} strokeWidth={1.8} />
              <span>ค้นหาลูกค้า…</span>
            </span>
            <kbd
              className="cc-mono"
              style={{
                fontSize: 11,
                color: INK.subtle,
                background: '#FFFFFF',
                border: `1px solid ${SURFACE.border}`,
                borderRadius: 5,
                padding: '1px 5px',
              }}
            >
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('directory')}
            title="Data Directory (สำหรับทีม Dev / Ops)"
            aria-label="Data Directory"
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              border: 0,
              background: activeTab === 'directory' ? BRAND.primarySoft : 'transparent',
              color: activeTab === 'directory' ? BRAND.primary : INK.muted,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background-color 140ms ease-out',
            }}
          >
            <Database size={17} strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('cases')}
            title={`แจ้งเตือนที่รอตรวจสอบ ${unackedAlerts} รายการ`}
            aria-label="Notifications"
            style={{
              position: 'relative',
              width: 36,
              height: 36,
              borderRadius: 10,
              border: 0,
              background: 'transparent',
              color: INK.muted,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Bell size={17} strokeWidth={1.75} />
            {unackedAlerts > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 7,
                  right: 8,
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#EB6367',
                  border: '1.5px solid #FFFFFF',
                }}
              />
            )}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 2 }}>
            <select
              value={actor}
              onChange={(e) => onActorChange(e.target.value)}
              title="ชื่อผู้ใช้งาน (บันทึกเมื่อกดรับทราบเคส)"
              style={{
                height: 32,
                border: 'none',
                background: 'transparent',
                color: INK.secondary,
                fontSize: 12.5,
                fontWeight: 500,
                padding: '0 4px',
                cursor: 'pointer',
              }}
            >
              <option value="CEO">CEO</option>
              <option value="Head of Media">Head of Media</option>
              <option value="PM">PM</option>
              <option value="Ad Ops">Ad Ops</option>
            </select>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: BRAND.primarySoft,
                color: BRAND.primary,
                fontWeight: 600,
                fontSize: 11,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {initialsOf(actor)}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
