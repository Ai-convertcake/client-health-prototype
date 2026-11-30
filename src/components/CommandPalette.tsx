import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import {
  Activity,
  ArrowRight,
  LayoutDashboard,
  MessageSquareWarning,
  Server,
  Users,
} from 'lucide-react';
import { INK, STATUS_STYLE } from '../config/theme';
import type { ClientListItem } from '../types';
import { fmtThb } from '../utils/format';
import type { NavTab } from './WorkspaceShell';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clients: ClientListItem[];
  onOpenClient: (client: string) => void;
  onSelectTab: (tab: NavTab) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onOpenChange,
  clients,
  onOpenClient,
  onSelectTab,
}) => {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [open, onOpenChange]);

  return (
    <Command.Dialog open={open} onOpenChange={onOpenChange} label="Search clients or views">
      <Command.Input placeholder="Search client name, PM, industry, or KPI…" />
      <Command.List>
        <Command.Empty>No matching clients or sections found.</Command.Empty>

        <Command.Group heading="Workspace">
          <Command.Item
            onSelect={() => {
              onSelectTab('clients');
              onOpenChange(false);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <Users size={15} strokeWidth={1.8} />
              All Clients — Home ({clients.length})
            </span>
            <ArrowRight size={13} style={{ color: INK.subtle }} />
          </Command.Item>
          <Command.Item
            onSelect={() => {
              onSelectTab('overview');
              onOpenChange(false);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <LayoutDashboard size={15} strokeWidth={1.8} />
              Executive Overview
            </span>
            <ArrowRight size={13} style={{ color: INK.subtle }} />
          </Command.Item>
          <Command.Item
            onSelect={() => {
              onSelectTab('complaints');
              onOpenChange(false);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <MessageSquareWarning size={15} strokeWidth={1.8} />
              Complaints & Team Actions
            </span>
            <ArrowRight size={13} style={{ color: INK.subtle }} />
          </Command.Item>
          <Command.Item
            onSelect={() => {
              onSelectTab('team');
              onOpenChange(false);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <Activity size={15} strokeWidth={1.8} />
              PM Team Load
            </span>
            <ArrowRight size={13} style={{ color: INK.subtle }} />
          </Command.Item>
          <Command.Item
            onSelect={() => {
              onSelectTab('system');
              onOpenChange(false);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <Server size={15} strokeWidth={1.8} />
              System & Data Health (Dev / Ops)
            </span>
            <ArrowRight size={13} style={{ color: INK.subtle }} />
          </Command.Item>
        </Command.Group>

        {clients.length > 0 && (
          <Command.Group heading={`Active Clients (${clients.length})`}>
            {clients.map((c) => {
              const st = STATUS_STYLE[c.risk_level];
              return (
                <Command.Item
                  key={c.client}
                  value={`${c.client} ${c.pm || ''} ${c.industry || ''} ${c.primary_kpi_metric || ''}`}
                  onSelect={() => {
                    onOpenClient(c.client);
                    onOpenChange(false);
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: st.dot,
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontWeight: 500,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {c.client}
                    </span>
                    {c.pm && <span style={{ fontSize: 12, color: INK.subtle }}>· {c.pm}</span>}
                  </span>
                  <span style={{ fontSize: 12, color: INK.muted, whiteSpace: 'nowrap' }}>
                    {c.spend_30d_thb ? fmtThb(c.spend_30d_thb, true) : st.label}
                  </span>
                </Command.Item>
              );
            })}
          </Command.Group>
        )}
      </Command.List>
    </Command.Dialog>
  );
};
