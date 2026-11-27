import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { BRAND, INK, SURFACE } from '../config/theme';
import type { ClientMessagesResponse } from '../types';
import { fmtNum, fmtShortDate } from '../utils/format';

interface MessagesPanelProps {
  clientName: string;
}

const REPLY_ORDER = ['under 5 sec', '5-60 sec', '1-5 min', '5-60 min', 'over 1 hour', 'no reply'];

function prettyLabel(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

export const MessagesPanel: React.FC<MessagesPanelProps> = ({ clientName }) => {
  const [days, setDays] = useState<number>(30);
  const [data, setData] = useState<ClientMessagesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    api
      .getClientMessages(clientName, days)
      .then((res) => {
        if (alive) setData(res);
      })
      .catch((e) => {
        if (alive) setError(String(e.message || e));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [clientName, days]);

  const parsed = useMemo(() => {
    const dims = data?.dimensions ?? [];
    const byDim = new Map<string, { label: string; conversations: number }[]>();
    for (const r of dims) {
      if (!byDim.has(r.dimension)) byDim.set(r.dimension, []);
      byDim.get(r.dimension)!.push({ label: r.label, conversations: r.conversations });
    }

    const mapOf = (dim: string) => {
      const m = new Map<string, number>();
      for (const r of byDim.get(dim) ?? []) {
        m.set(r.label.toLowerCase(), (m.get(r.label.toLowerCase()) || 0) + r.conversations);
      }
      return m;
    };

    const stageMap = mapOf('lead_stage');
    const qualityMap = mapOf('lead_quality');
    const priceMap = mapOf('price_given');
    const replyMap = mapOf('reply_time');
    const replyBoughtMap = mapOf('reply_bought');
    const blockerBoughtMap = mapOf('blocker_bought');

    const totalCrmChats = Array.from(stageMap.values()).reduce((a, b) => a + b, 0);
    const genuine = qualityMap.get('genuine') || 0;
    const lowQual = qualityMap.get('low_quality') || 0;
    const spam = qualityMap.get('spam') || 0;
    const qualityTot = genuine + lowQual + spam;

    const priceGiven = priceMap.get('yes') || 0;
    const consideration = (stageMap.get('consideration') || 0) + (stageMap.get('intent') || 0) + (stageMap.get('purchase') || 0);
    const intentPlus = (stageMap.get('intent') || 0) + (stageMap.get('purchase') || 0);
    const purchased = stageMap.get('purchase') || 0;

    // Reply speed rows with close rate
    const replyKeys = Array.from(new Set([...REPLY_ORDER, ...replyMap.keys()])).filter((k) => (replyMap.get(k) || 0) > 0);
    const totalReplies = replyKeys.reduce((a, k) => a + (replyMap.get(k) || 0), 0);
    const replyRows = replyKeys.map((k) => {
      const count = replyMap.get(k) || 0;
      const bought = replyBoughtMap.get(k) || 0;
      return {
        label: k,
        count,
        share: totalReplies > 0 ? (count / totalReplies) * 100 : 0,
        bought,
        closeRate: count > 0 ? (bought / count) * 100 : 0,
      };
    });

    // Blockers (objections / where chats go quiet)
    const blockers = (byDim.get('blocker') ?? []).slice(0, 14).map((b) => {
      const bought = blockerBoughtMap.get(b.label.toLowerCase()) || 0;
      return {
        label: b.label,
        count: b.conversations,
        bought,
        closeRate: b.conversations > 0 ? (bought / b.conversations) * 100 : 0,
      };
    });

    const buyingSignals = (byDim.get('buying_signal_group') ?? []).slice(0, 10);
    const concerns = (byDim.get('concern') ?? []).slice(0, 12);

    return {
      totalCrmChats,
      genuine,
      lowQual,
      spam,
      qualityTot,
      priceGiven,
      consideration,
      intentPlus,
      purchased,
      replyRows,
      blockers,
      buyingSignals,
      concerns,
    };
  }, [data]);

  if (loading && !data) {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="cc-skeleton" style={{ height: 220 }} />
        <div className="cc-skeleton" style={{ height: 260 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 16, borderRadius: 10, background: '#FDECEC', color: '#B00000' }}>
        Failed to load messages data: {error}
      </div>
    );
  }

  const daily = data?.daily ?? [];
  const maxDaily = Math.max(
    ...daily.map((d) => Math.max(d.ad_messages, d.crm_chats)),
    1,
  );
  const lineDaily = data?.line_daily ?? [];
  const maxLine = Math.max(...lineDaily.map((d) => d.client_messages + d.staff_messages), 1);
  const lineClientSum = lineDaily.reduce((a, d) => a + d.client_messages, 0);
  const lineStaffSum = lineDaily.reduce((a, d) => a + d.staff_messages, 0);

  const funnelSteps = [
    { label: 'Ad Messages', value: data?.total_ad_messages ?? 0, sub: 'Paid platforms (ad_daily)' },
    { label: 'LeadCRM Chats', value: parsed.totalCrmChats, sub: 'Tracked inbox threads' },
    { label: 'Genuine Leads', value: parsed.genuine, sub: parsed.qualityTot > 0 ? `${((parsed.genuine / parsed.qualityTot) * 100).toFixed(0)}% genuine` : '—' },
    { label: 'Price Quoted', value: parsed.priceGiven, sub: parsed.totalCrmChats > 0 ? `${((parsed.priceGiven / parsed.totalCrmChats) * 100).toFixed(0)}% of chats` : '—' },
    { label: 'High Intent+', value: parsed.intentPlus, sub: parsed.totalCrmChats > 0 ? `${((parsed.intentPlus / parsed.totalCrmChats) * 100).toFixed(1)}% of chats` : '—' },
    { label: 'Purchased', value: parsed.purchased, sub: parsed.totalCrmChats > 0 ? `${((parsed.purchased / parsed.totalCrmChats) * 100).toFixed(1)}% close rate` : '—' },
  ];

  const maxFunnel = Math.max(...funnelSteps.map((s) => s.value), 1);

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* Range Selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div className="cc-seg">
          {[7, 14, 30, 90].map((d) => (
            <button key={d} type="button" data-active={days === d} onClick={() => setDays(d)}>
              {d}D
            </button>
          ))}
        </div>
        <span style={{ fontSize: 12.5, color: INK.muted }}>
          Sources: <code className="cc-mono">ad_daily</code> · <code className="cc-mono">lead_crm_daily</code> ·{' '}
          <code className="cc-mono">form_submit_daily</code> · <code className="cc-mono">line_activity_daily</code> (PII-free)
        </span>
      </div>

      {/* SECTION 1: MESSAGE FUNNEL & LEAD QUALITY */}
      <section className="cc-hero-card" style={{ display: 'grid', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 650, letterSpacing: '-0.3px' }}>
              Inbox & Message Sales Funnel
            </h3>
            <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
              Last {days} days ·{' '}
              {data?.has_lead_crm
                ? 'LeadCRM connected — full inbox qualification & close tracking active'
                : 'LeadCRM not connected for this client — showing Paid Media messages & forms only'}
            </div>
          </div>

          {parsed.qualityTot > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 999, background: '#E6F1EA', color: '#286343' }}>
                Genuine {((parsed.genuine / parsed.qualityTot) * 100).toFixed(0)}%
              </span>
              <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 999, background: '#FFF3DC', color: '#A15C00' }}>
                Low quality {((parsed.lowQual / parsed.qualityTot) * 100).toFixed(0)}%
              </span>
              <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 999, background: '#FDECEC', color: '#B00000' }}>
                Spam {((parsed.spam / parsed.qualityTot) * 100).toFixed(0)}%
              </span>
            </div>
          )}
        </div>

        {/* Funnel Bars */}
        {data?.has_lead_crm ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            {funnelSteps.map((s, idx) => {
              const barPct = Math.max(4, (s.value / maxFunnel) * 100);
              return (
                <div
                  key={s.label}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: SURFACE.pageBg,
                    border: `1px solid ${SURFACE.divider}`,
                    display: 'grid',
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: 12, color: INK.muted }}>{s.label}</span>
                  <strong style={{ fontSize: 24, fontWeight: 650, letterSpacing: '-0.6px', lineHeight: 1.1 }}>
                    {fmtNum(s.value)}
                  </strong>
                  <div style={{ height: 5, borderRadius: 3, background: SURFACE.divider }}>
                    <div
                      style={{
                        height: 5,
                        borderRadius: 3,
                        width: `${barPct.toFixed(1)}%`,
                        background: idx === funnelSteps.length - 1 ? '#2F8A57' : BRAND.primary,
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 11.5, color: INK.muted }}>{s.sub}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 36, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: 12.5, color: INK.muted }}>Paid Ad Messages ({days}D)</div>
              <div style={{ fontSize: 32, fontWeight: 650, letterSpacing: '-0.8px' }}>
                {fmtNum(data?.total_ad_messages ?? 0)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12.5, color: INK.muted }}>Paid Ad Leads ({days}D)</div>
              <div style={{ fontSize: 32, fontWeight: 650, letterSpacing: '-0.8px' }}>
                {fmtNum(data?.total_ad_leads ?? 0)}
              </div>
            </div>
            {(data?.total_form_submissions ?? 0) > 0 && (
              <div>
                <div style={{ fontSize: 12.5, color: INK.muted }}>Form Submissions ({days}D)</div>
                <div style={{ fontSize: 32, fontWeight: 650, letterSpacing: '-0.8px' }}>
                  {fmtNum(data?.total_form_submissions ?? 0)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Daily Messages Bar Chart */}
        {daily.length > 0 && (
          <div style={{ borderTop: `1px solid ${SURFACE.divider}`, paddingTop: 14, display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: INK.muted }}>
              <span style={{ display: 'flex', gap: 14 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: BRAND.primary }} />
                  {data?.has_lead_crm ? 'LeadCRM chats' : 'Paid ad messages'}
                </span>
                {data?.has_lead_crm && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: '#c8d3fb' }} />
                    Paid ad messages
                  </span>
                )}
              </span>
              <span>
                {fmtShortDate(daily[0].day)} – {fmtShortDate(daily[daily.length - 1].day)}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 105 }}>
              {daily.map((d) => {
                const primaryVal = data?.has_lead_crm ? d.crm_chats : d.ad_messages;
                const h1 = (primaryVal / maxDaily) * 100;
                const h2 = data?.has_lead_crm ? (d.ad_messages / maxDaily) * 100 : 0;
                return (
                  <div
                    key={d.day}
                    title={`${d.day}: Ad msgs ${d.ad_messages}, CRM chats ${d.crm_chats}, Bought ${d.crm_bought}`}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      height: '100%',
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: 1,
                    }}
                  >
                    <div
                      style={{
                        flex: 1,
                        height: `${Math.max(2, h1).toFixed(1)}%`,
                        background: BRAND.primary,
                        borderRadius: '3px 3px 0 0',
                      }}
                    />
                    {data?.has_lead_crm && (
                      <div
                        style={{
                          flex: 1,
                          height: `${Math.max(h2 > 0 ? 2 : 0, h2).toFixed(1)}%`,
                          background: '#c8d3fb',
                          borderRadius: '3px 3px 0 0',
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 2: ADMIN REPLY SPEED vs % BOUGHT */}
      {parsed.replyRows.length > 0 && (
        <section className="cc-hero-card" style={{ display: 'grid', gap: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 650, letterSpacing: '-0.3px' }}>
              Admin Reply Time vs. % Bought
            </h3>
            <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
              Proves whether slow inbox responses are leaking paid ad conversions · Source:{' '}
              <code className="cc-mono">lead_crm_daily (reply_time / reply_bought)</code>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: 540, borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${SURFACE.border}`, color: INK.muted, fontSize: 12 }}>
                  <th style={{ textAlign: 'left', padding: '8px 6px', fontWeight: 500 }}>Reply bucket</th>
                  <th style={{ textAlign: 'left', padding: '8px 6px', fontWeight: 500, width: '36%' }}>Volume share</th>
                  <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 500 }}>Chats</th>
                  <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 500 }}>Bought</th>
                  <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 500 }}>% Bought</th>
                </tr>
              </thead>
              <tbody>
                {parsed.replyRows.map((r) => {
                  const slow = r.label === 'over 1 hour' || r.label === 'no reply';
                  return (
                    <tr key={r.label} style={{ borderBottom: `1px solid ${SURFACE.divider}` }}>
                      <td style={{ padding: '9px 6px', fontWeight: 600, color: slow ? '#B00000' : INK.primary }}>
                        {r.label}
                      </td>
                      <td style={{ padding: '9px 6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1, height: 6, borderRadius: 3, background: SURFACE.divider }}>
                            <div
                              style={{
                                height: 6,
                                borderRadius: 3,
                                width: `${r.share.toFixed(1)}%`,
                                background: slow ? '#CC0000' : BRAND.primary,
                              }}
                            />
                          </div>
                          <span style={{ fontSize: 12, color: INK.muted, width: 38, textAlign: 'right' }}>
                            {r.share.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', padding: '9px 6px' }}>{fmtNum(r.count)}</td>
                      <td style={{ textAlign: 'right', padding: '9px 6px', fontWeight: 500 }}>{fmtNum(r.bought)}</td>
                      <td
                        style={{
                          textAlign: 'right',
                          padding: '9px 6px',
                          fontWeight: 650,
                          color: r.closeRate >= 5 ? '#286343' : slow ? '#B00000' : INK.primary,
                        }}
                      >
                        {r.closeRate.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* SECTION 3: TWO-COLUMN OBJECTIONS/BLOCKERS + BUYING SIGNALS & TOPICS */}
      {data?.has_lead_crm && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, alignItems: 'start' }}>
          {/* Blockers / Where chats go quiet */}
          <section className="cc-card" style={{ padding: '18px 20px', display: 'grid', gap: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                Top Objections & Where Chats Go Quiet
              </h3>
              <div style={{ fontSize: 12, color: INK.muted, marginTop: 2 }}>
                blocker & blocker_bought ({days}D)
              </div>
            </div>
            {parsed.blockers.length > 0 ? (
              <div style={{ display: 'grid', gap: 8 }}>
                {(() => {
                  const mx = Math.max(...parsed.blockers.map((b) => b.count), 1);
                  return parsed.blockers.map((b) => (
                    <div key={b.label} style={{ display: 'grid', gap: 3, fontSize: 13 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ fontWeight: 500 }}>{prettyLabel(b.label)}</span>
                        <span style={{ whiteSpace: 'nowrap' }}>
                          <strong>{fmtNum(b.count)}</strong>
                          {b.bought > 0 && (
                            <span style={{ fontSize: 11.5, color: '#286343' }}> · {b.closeRate.toFixed(0)}% bought</span>
                          )}
                        </span>
                      </div>
                      <div style={{ height: 5, borderRadius: 3, background: SURFACE.divider }}>
                        <div
                          style={{
                            height: 5,
                            borderRadius: 3,
                            width: `${((b.count / mx) * 100).toFixed(1)}%`,
                            background: '#F29D12',
                          }}
                        />
                      </div>
                    </div>
                  ));
                })()}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: INK.muted }}>No blockers logged in this period.</p>
            )}
          </section>

          {/* Buying Signals + Topics/Concerns */}
          <div style={{ display: 'grid', gap: 20 }}>
            <section className="cc-card" style={{ padding: '18px 20px', display: 'grid', gap: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Buying Signal Breakdown</h3>
                <div style={{ fontSize: 12, color: INK.muted, marginTop: 2 }}>buying_signal_group ({days}D)</div>
              </div>
              <div style={{ display: 'grid', gap: 7 }}>
                {parsed.buyingSignals.map((s) => (
                  <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span>{s.label}</span>
                    <strong>{fmtNum(s.conversations)}</strong>
                  </div>
                ))}
                {parsed.buyingSignals.length === 0 && (
                  <p style={{ margin: 0, fontSize: 13, color: INK.muted }}>No buying signal tags in this period.</p>
                )}
              </div>
            </section>

            <section className="cc-card" style={{ padding: '18px 20px', display: 'grid', gap: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Top Customer Topics & Questions</h3>
                <div style={{ fontSize: 12, color: INK.muted, marginTop: 2 }}>concern ({days}D)</div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {parsed.concerns.map((c) => (
                  <span
                    key={c.label}
                    style={{
                      fontSize: 12.5,
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: SURFACE.pageBg,
                      border: `1px solid ${SURFACE.border}`,
                      color: INK.primary,
                    }}
                  >
                    {prettyLabel(c.label)}{' '}
                    <strong style={{ color: BRAND.primary }}>{fmtNum(c.conversations)}</strong>
                  </span>
                ))}
                {parsed.concerns.length === 0 && (
                  <p style={{ margin: 0, fontSize: 13, color: INK.muted }}>No topics logged in this period.</p>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* SECTION 4: CLIENT LINE GROUP ACTIVITY (CLIENT vs STAFF) & FORM SUBMISSIONS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, alignItems: 'start' }}>
        <section className="cc-card" style={{ padding: '18px 20px', display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>LINE Group Daily Activity ({days}D)</h3>
              <div style={{ fontSize: 12, color: INK.muted, marginTop: 2 }}>
                Client ({fmtNum(lineClientSum)}) vs Convert Cake Staff ({fmtNum(lineStaffSum)}) · PII-free counts
              </div>
            </div>
          </div>

          {lineDaily.length > 0 ? (
            <>
              <div style={{ display: 'flex', gap: 14, fontSize: 12, color: INK.muted }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: '#06C755' }} />
                  Client messages
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: BRAND.primary }} />
                  Staff replies
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#CC0000' }} />
                  Sentiment ≥ 3
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 100 }}>
                {lineDaily.map((d) => {
                  const tot = d.client_messages + d.staff_messages;
                  const hTot = (tot / maxLine) * 100;
                  const cPct = tot > 0 ? (d.client_messages / tot) * 100 : 0;
                  const sPct = tot > 0 ? (d.staff_messages / tot) * 100 : 0;
                  const flagged = d.sentiment_max != null && d.sentiment_max >= 3;
                  return (
                    <div
                      key={d.day}
                      title={`${d.day}: Client ${d.client_messages}, Staff ${d.staff_messages}${d.sentiment_max != null ? `, Sentiment ${d.sentiment_max}` : ''}`}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-end',
                        alignItems: 'center',
                      }}
                    >
                      {flagged && (
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#CC0000', marginBottom: 3 }} />
                      )}
                      <div
                        style={{
                          width: '100%',
                          height: `${Math.max(tot > 0 ? 4 : 0, hTot).toFixed(1)}%`,
                          display: 'flex',
                          flexDirection: 'column-reverse',
                          borderRadius: '3px 3px 0 0',
                          overflow: 'hidden',
                        }}
                      >
                        <div style={{ height: `${cPct.toFixed(1)}%`, background: '#06C755' }} />
                        <div style={{ height: `${sPct.toFixed(1)}%`, background: BRAND.primary }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <p style={{ margin: 0, fontSize: 13, color: INK.muted }}>No LINE group activity recorded in the last {days} days.</p>
          )}
        </section>

        {(data?.forms.length ?? 0) > 0 && (
          <section className="cc-card" style={{ padding: '18px 20px', display: 'grid', gap: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Lead Form Submissions ({days}D)</h3>
              <div style={{ fontSize: 12, color: INK.muted, marginTop: 2 }}>
                form_submit_daily · {fmtNum(data?.total_form_submissions ?? 0)} total
              </div>
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              {data!.forms.slice(0, 10).map((f) => (
                <div key={f.campaign} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.campaign}</span>
                  <strong>{fmtNum(f.submissions)}</strong>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
