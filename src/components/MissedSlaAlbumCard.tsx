import { useMemo, useState } from 'react';
import {
  Album3D,
  Alert3D,
  Chat3D,
  Check3D,
  Clock3D,
  Comment3D,
  ExternalLink3D,
  Eye3D,
  Trash3D,
} from './Icons3D';
import { formatNumber } from '../lib/dateUtils';
import { formatDurationKhmer, formatExactDateTime, formatReplyTimeSmart } from '../lib/responseTime';
import type { FacebookPage, MissedSlaAlert, PageInteraction } from '../types/report';

interface MissedSlaAlbumCardProps {
  alerts: MissedSlaAlert[];
  pagesById: Map<string, FacebookPage>;
  interactionsById: Map<string, PageInteraction>;
  selectedPageId: string;
  nowMs: number;
  searchQuery?: string;
  onInspectAlert: (interaction: PageInteraction) => void;
  onRequestDeleteAlert: (alert: MissedSlaAlert) => void;
  onRequestClearAlerts: (alerts: MissedSlaAlert[], label: string) => void;
}

type AlbumStatusFilter = 'all' | 'unreplied' | 'replied_late';

function buildFallbackInteractionFromAlert(
  alert: MissedSlaAlert,
  displayPageName: string,
): PageInteraction {
  return {
    id: alert.interactionId,
    ownerId: alert.ownerId,
    pageId: alert.pageId,
    fbPageId: alert.fbPageId,
    pageName: displayPageName,
    interactionType: alert.interactionType,
    externalId: alert.externalId,
    actorId: alert.actorId,
    actorName: alert.actorName,
    message: alert.message,
    date: alert.date,
    occurredAt: alert.occurredAt,
    permalinkUrl: alert.permalinkUrl,
    responderId: alert.responderId,
    responderName: alert.responderName,
    replyMessage: alert.replyMessage,
    repliedAt: alert.repliedAt,
    replyToName: '',
    latestSenderRole: alert.repliedAt ? 'responder' : 'customer',
    latestSenderName: alert.repliedAt
      ? alert.responderName || displayPageName
      : alert.actorName,
    createdAt: alert.createdAt,
    updatedAt: alert.updatedAt,
  };
}

export function MissedSlaAlbumCard({
  alerts,
  pagesById,
  interactionsById,
  selectedPageId,
  nowMs,
  searchQuery = '',
  onInspectAlert,
  onRequestDeleteAlert,
  onRequestClearAlerts,
}: MissedSlaAlbumCardProps) {
  const [statusFilter, setStatusFilter] = useState<AlbumStatusFilter>('all');
  const [expanded, setExpanded] = useState(true);

  const pageScopedAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((alert) => {
      if (selectedPageId !== 'all' && alert.pageId !== selectedPageId) return false;
      if (q) {
        const displayPage = pagesById.get(alert.pageId)?.name ?? alert.pageName;
        const hay =
          `${alert.actorName} ${alert.responderName} ${alert.message} ${alert.replyMessage} ${displayPage} ${alert.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [alerts, selectedPageId, searchQuery, pagesById]);

  const counts = useMemo(() => {
    let unreplied = 0;
    let repliedLate = 0;
    for (const a of pageScopedAlerts) {
      if (a.status === 'replied_late') repliedLate += 1;
      else unreplied += 1;
    }
    return {
      total: pageScopedAlerts.length,
      unreplied,
      repliedLate,
    };
  }, [pageScopedAlerts]);

  const visibleAlerts = useMemo(() => {
    if (statusFilter === 'all') return pageScopedAlerts;
    return pageScopedAlerts.filter((a) => a.status === statusFilter);
  }, [pageScopedAlerts, statusFilter]);

  const scopeLabel =
    selectedPageId === 'all'
      ? 'គ្រប់ Page ទាំងអស់'
      : pagesById.get(selectedPageId)?.name ?? 'Page Facebook';

  return (
    <section
      aria-label="អាល់ប៊ុមកំណត់ត្រាមិន Reply ឬ ទុកចោល (≥ ១៥ នាទី)"
      className="animate-card-in card-hover-lift bg-gradient-to-br from-rose-50/70 via-white to-amber-50/40 border border-rose-200/90 rounded-2xl overflow-hidden shadow-xs"
      style={{ ['--stagger' as string]: 1 }}
    >
      {/* Album Header */}
      <div className="px-5 py-4 border-b border-rose-200/70 bg-white/80 backdrop-blur-xs flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <Album3D className="w-9 h-9 mt-0.5 icon-3d-float" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  អាល់ប៊ុមកំណត់ត្រាមិន Reply / ទុកចោល (≥ ១៥ នាទី)
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200 font-mono tabular-nums text-xs font-bold">
                  {formatNumber(counts.total)} ករណី
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                កត់ត្រាទុកដោយស្វ័យប្រវត្តិគ្រប់ពេលអ្នកឆ្លើយតបទុកចោល ឬ Reply យឺត ≥ ១៥ នាទី ដើម្បីងាយស្វែងរក និងតាមដាន ({scopeLabel})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {counts.total > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  <span>{expanded ? 'បង្រួមអាល់ប៊ុម' : `បើកមើល (${counts.total})`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestClearAlerts(visibleAlerts, scopeLabel)}
                  disabled={visibleAlerts.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 whitespace-nowrap"
                >
                  <Trash3D className="w-4 h-4" />
                  <span>សម្អាតអាល់ប៊ុម</span>
                </button>
              </>
            )}
          </div>
        </div>

        {counts.total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-rose-100/60 rounded-lg">
              {(
                [
                  { key: 'all', label: `ទាំងអស់ (${formatNumber(counts.total)})` },
                  { key: 'unreplied', label: `ទុកចោលមិន Reply (${formatNumber(counts.unreplied)})` },
                  { key: 'replied_late', label: `Reply យឺត ≥១៥ នាទី (${formatNumber(counts.repliedLate)})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                    statusFilter === tab.key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="inline-flex items-center gap-1.5 text-[11px] text-rose-700 font-medium">
              <Clock3D className="w-4 h-4" />
              <span>កំពុងតាមដាន Live ១ វិនាទី</span>
            </div>
          </div>
        )}
      </div>

      {/* Album Content */}
      {counts.total === 0 ? (
        <div className="px-5 py-4 flex items-center gap-3 text-xs text-slate-600 bg-white/60">
          <Check3D className="w-6 h-6 shrink-0" />
          <span>
            មិនទាន់មានកំណត់ត្រាទុកចោល ឬ Reply យឺត (≥ ១៥ នាទី) ក្នុងអាល់ប៊ុមសម្រាប់ «{scopeLabel}» ទេ។
          </span>
        </div>
      ) : expanded ? (
        visibleAlerts.length === 0 ? (
          <div className="px-5 py-6 text-center text-xs text-slate-500 bg-white/60">
            មិនមានកំណត់ត្រាក្នុងតម្រងនេះទេ។
          </div>
        ) : (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto">
            {visibleAlerts.map((alert, idx) => {
              const displayPageName = pagesById.get(alert.pageId)?.name ?? alert.pageName;
              const matchedInteraction =
                interactionsById.get(alert.interactionId) ??
                buildFallbackInteractionFromAlert(alert, displayPageName);
              const isUnreplied = alert.status === 'unreplied';
              const startMs = alert.occurredAt ? Date.parse(alert.occurredAt) : Number.NaN;
              const liveElapsedMs =
                isUnreplied && !Number.isNaN(startMs)
                  ? Math.max(alert.durationMs, nowMs - startMs)
                  : alert.durationMs;
              const replyTimeLabel = alert.repliedAt
                ? formatReplyTimeSmart(alert.occurredAt, alert.repliedAt)
                : '';

              return (
                <article
                  key={alert.id}
                  className={`animate-row-in card-hover-lift rounded-xl border p-3.5 bg-white flex flex-col justify-between gap-2.5 ${
                    isUnreplied
                      ? 'border-red-200/90 shadow-2xs'
                      : 'border-amber-200/90 shadow-2xs'
                  }`}
                  style={{ ['--stagger' as string]: idx }}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {alert.interactionType === 'chat' ? (
                          <Chat3D className="w-6 h-6 shrink-0" />
                        ) : (
                          <Comment3D className="w-6 h-6 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {alert.actorName}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {displayPageName} · {alert.interactionType === 'chat' ? 'Chat' : 'Comment'}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRequestDeleteAlert(alert)}
                        className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                        title="លុបចេញពីអាល់ប៊ុម"
                        aria-label={`លុបកំណត់ត្រារបស់ ${alert.actorName}`}
                      >
                        <Trash3D className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Status & Live Elapsed */}
                    <div
                      className={`rounded-lg px-2.5 py-1.5 border text-xs flex items-center justify-between gap-2 ${
                        isUnreplied
                          ? 'bg-red-50/80 border-red-200 text-red-800'
                          : 'bg-amber-50/80 border-amber-200 text-amber-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-semibold truncate">
                        {isUnreplied ? (
                          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                        ) : (
                          <Alert3D className="w-4 h-4 shrink-0" />
                        )}
                        <span className="truncate">
                          {isUnreplied ? 'ទុកចោលមិនទាន់ Reply' : 'Reply យឺត ≥ ១៥ នាទី'}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums font-bold shrink-0">
                        {formatDurationKhmer(liveElapsedMs)}
                      </span>
                    </div>

                    {/* Customer Message Snippet */}
                    <div className="text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-2 line-clamp-2">
                      {alert.message || '(មិនមានខ្លឹមសារអក្សរ)'}
                    </div>

                    {/* Stacked Responder & Reply Time */}
                    <div className="text-[11px] space-y-0.5 pt-0.5">
                      <div className="text-slate-500 font-mono tabular-nums">
                        ផ្ញើម៉ោង៖ {formatExactDateTime(alert.occurredAt, alert.date)}
                      </div>
                      {alert.responderName ? (
                        <div className="pt-0.5">
                          <div className="font-semibold text-emerald-700 truncate">
                            អ្នកឆ្លើយតប៖ {alert.responderName}
                          </div>
                          {replyTimeLabel && (
                            <div className="font-mono tabular-nums text-slate-500">
                              ម៉ោង Reply៖ {replyTimeLabel}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="font-semibold text-red-700">
                          អ្នកឆ្លើយតប៖ មិនទាន់ឆ្លើយតប
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onInspectAlert(matchedInteraction)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md whitespace-nowrap"
                    >
                      <Eye3D className="w-4 h-4" />
                      <span>មើលលម្អិត</span>
                    </button>

                    {alert.permalinkUrl ? (
                      <a
                        href={alert.permalinkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-animated inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                      >
                        <span>មើល Post</span>
                        <ExternalLink3D className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-slate-400">រក្សាទុកក្នុងអាល់ប៊ុម</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : null}
    </section>
  );
}
