import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import { ArrowRight, Database, LayoutDashboard, MessageSquareWarning, Users } from 'lucide-react';
import { INK, STATUS_STYLE } from '../config/theme';
import type { ClientListItem } from '../types';
import { fmtThb } from '../utils/format';
import type { NavTab } from './Header';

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
    <Command.Dialog open={open} onOpenChange={onOpenChange} label="ค้นหาลูกค้าหรือเมนู">
      <Command.Input placeholder="พิมพ์ชื่อลูกค้า, PM, อุตสาหกรรม หรือเมนู…" />
      <Command.List>
        <Command.Empty>ไม่พบลูกค้าหรือเมนูที่ตรงกับคำค้นหา</Command.Empty>

        <Command.Group heading="เมนูหลัก">
          <Command.Item
            onSelect={() => {
              onSelectTab('overview');
              onOpenChange(false);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <LayoutDashboard size={15} strokeWidth={1.75} />
              ภาพรวมผู้บริหาร (Overview)
            </span>
            <ArrowRight size={13} style={{ color: INK.subtle }} />
          </Command.Item>
          <Command.Item
            onSelect={() => {
              onSelectTab('clients');
              onOpenChange(false);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <Users size={15} strokeWidth={1.75} />
              รายชื่อลูกค้าทั้งหมด ({clients.length})
            </span>
            <ArrowRight size={13} style={{ color: INK.subtle }} />
          </Command.Item>
          <Command.Item
            onSelect={() => {
              onSelectTab('cases');
              onOpenChange(false);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <MessageSquareWarning size={15} strokeWidth={1.75} />
              เคสลูกค้า คอมเมนต์ Slack และแจ้งเตือน
            </span>
            <ArrowRight size={13} style={{ color: INK.subtle }} />
          </Command.Item>
          <Command.Item
            onSelect={() => {
              onSelectTab('directory');
              onOpenChange(false);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <Database size={15} strokeWidth={1.75} />
              Data Directory (แหล่งข้อมูลและตาราง Postgres)
            </span>
            <ArrowRight size={13} style={{ color: INK.subtle }} />
          </Command.Item>
        </Command.Group>

        {clients.length > 0 && (
          <Command.Group heading={`ลูกค้าทั้งหมด (${clients.length})`}>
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
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: st.dot,
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.client}
                    </span>
                    {c.pm && <span style={{ fontSize: 12, color: INK.subtle }}>· PM {c.pm}</span>}
                  </span>
                  <span style={{ fontSize: 12, color: INK.muted, whiteSpace: 'nowrap' }}>
                    {c.spend_30d_thb ? fmtThb(c.spend_30d_thb, true) : st.labelTh}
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
