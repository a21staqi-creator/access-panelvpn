import React, { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Cpu,
  Gamepad2,
  Globe,
  HardDrive,
  HardDriveDownload,
  Instagram,
  ShieldAlert,
  Sparkles,
  Users,
  Youtube,
} from 'lucide-react';
import { t } from '../i18n/translations';
import {
  AuditLogEntry,
  LanguageCode,
  NavSection,
  RealServerMetrics,
  ServerNode,
  ServerPresetId,
  VpnCoreConfig,
  VpnUser,
} from '../types/vpn';
import { WorldTopologyMap } from './WorldTopologyMap';

interface DashboardViewProps {
  lang: LanguageCode;
  users: VpnUser[];
  nodes: ServerNode[];
  cores: VpnCoreConfig[];
  metrics: RealServerMetrics | null;
  auditLogs: AuditLogEntry[];
  onNavigate: (section: NavSection, preset?: ServerPresetId) => void;
}

const PRESET_CARDS: {
  id: ServerPresetId;
  titleKey: string;
  subKey: string;
  coresLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'gaming',
    titleKey: 'preset_gaming_title',
    subKey: 'preset_gaming_sub',
    coresLabel: 'WireGuard · Hysteria2 · AmneziaWG',
    icon: Gamepad2,
  },
  {
    id: 'instagram',
    titleKey: 'preset_instagram_title',
    subKey: 'preset_instagram_sub',
    coresLabel: 'Xray Reality · Sing-box · Hysteria2',
    icon: Instagram,
  },
  {
    id: 'youtube',
    titleKey: 'preset_youtube_title',
    subKey: 'preset_youtube_sub',
    coresLabel: 'Sing-box 4K · TUIC v5 · AdGuard DNS',
    icon: Youtube,
  },
  {
    id: 'ai_trade',
    titleKey: 'preset_ai_title',
    subKey: 'preset_ai_sub',
    coresLabel: 'Static Clean IP · Xray · OpenVPN',
    icon: Sparkles,
  },
  {
    id: 'anti_censor',
    titleKey: 'preset_anticensor_title',
    subKey: 'preset_anticensor_sub',
    coresLabel: 'Reality + Fragment · AmneziaWG',
    icon: ShieldAlert,
  },
  {
    id: 'download',
    titleKey: 'preset_download_title',
    subKey: 'preset_download_sub',
    coresLabel: 'BBR v3 · WireGuard · Shadowsocks',
    icon: HardDriveDownload,
  },
];

const RING_COLORS = ['#facc15', '#bef264', '#eab308', '#a3e635', '#fde047', '#ca8a04'];

function formatUptime(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  return `${hrs}h ${mins}m`;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  users,
  nodes,
  cores,
  metrics,
  auditLogs,
  onNavigate,
}) => {
  const [hoveredUserIdx, setHoveredUserIdx] = useState<number | null>(null);

  const activeUsersCount = users.filter((u) => u.status === 'active').length;
  const totalUserConsumedGb = users.reduce((acc, u) => acc + u.usedTrafficGb, 0);
  const totalUserQuotaGb = users.reduce((acc, u) => acc + u.dataLimitGb, 0);
  const onlineNodesCount = nodes.filter((n) => n.status === 'online').length;
  const enabledCoresCount = cores.filter((c) => c.enabled).length;

  // Real Top Users Consumption Bar Chart (zero fake series!)
  const chartUsers = users.slice(0, 6);
  const maxBarGb = Math.max(10, ...chartUsers.map((u) => Math.max(u.usedTrafficGb, u.dataLimitGb || 50)));

  // Core Donut calculation from real configured cores
  const topCores = cores.filter((c) => c.enabled).slice(0, 6);
  const totalCoreConns = topCores.reduce((acc, c) => acc + c.activeConnections, 0) || 1;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
            {t(lang, 'dash_title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl">
            {t(lang, 'dash_subtitle')}
          </p>
        </div>
        <button
          onClick={() => onNavigate('wizard')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-yellow-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{t(lang, 'cta_quickCreate')}</span>
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>

      {/* Real VPS Hardware & Database KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>{t(lang, 'kpi_activeUsers')}</span>
            <Users className="h-4 w-4 text-yellow-500 dark:text-yellow-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-tabular text-zinc-950 dark:text-zinc-50">
              {activeUsersCount}
            </span>
            <span className="text-xs text-zinc-500 font-mono-tabular">/ {users.length}</span>
          </div>
          <p className="mt-1 text-xs text-yellow-600 dark:text-yellow-400 font-mono-tabular">
            {users.reduce((a, u) => a + u.onlineDevices, 0)}{' '}
            {lang === 'fa' ? 'اتصال فعال ثبت‌شده' : 'active sessions'}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>{t(lang, 'kpi_bandwidth')}</span>
            <Activity className="h-4 w-4 text-lime-500 dark:text-lime-300" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-tabular text-zinc-950 dark:text-zinc-50">
              {totalUserConsumedGb.toFixed(1)}
            </span>
            <span className="text-xs text-zinc-500">GB</span>
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular">
            {lang === 'fa'
              ? `مجموع حجم تخصیص‌یافته: ${totalUserQuotaGb} GB`
              : `Allocated quota: ${totalUserQuotaGb} GB`}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>{lang === 'fa' ? 'رم و پردازنده واقعی سرور' : 'Live VPS Host Load'}</span>
            <HardDrive className="h-4 w-4 text-yellow-500 dark:text-yellow-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-tabular text-zinc-950 dark:text-zinc-50">
              {metrics ? `${metrics.memUsagePercent}%` : '—'}
            </span>
            <span className="text-xs text-zinc-500 font-mono-tabular">
              {metrics ? `${metrics.memUsedGb}/${metrics.memTotalGb} GB` : ''}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular truncate">
            {metrics
              ? `${metrics.cpuCores} vCPU · Load ${metrics.loadAvg1m} · Up ${formatUptime(metrics.uptimeSeconds)}`
              : 'Reading host metrics...'}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>{t(lang, 'kpi_activeCores')} & {t(lang, 'kpi_nodesOnline')}</span>
            <Cpu className="h-4 w-4 text-lime-500 dark:text-lime-300" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-tabular text-zinc-950 dark:text-zinc-50">
              {enabledCoresCount}
            </span>
            <span className="text-xs text-zinc-500 font-mono-tabular">
              / {cores.length} {lang === 'fa' ? 'هسته' : 'cores'}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular">
            {onlineNodesCount}/{nodes.length} {lang === 'fa' ? 'نود آنلاین' : 'nodes online'} · DB{' '}
            {metrics?.dbSizeKb ?? 0} KB
          </p>
        </div>
      </div>

      {/* Interactive Global Map + Core Distribution Ring */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <WorldTopologyMap lang={lang} nodes={nodes} onSelectNode={() => onNavigate('nodes')} />
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {lang === 'fa' ? 'توزیع هسته‌های فعال' : 'Active Core Distribution'}
            </h2>
            <button
              onClick={() => onNavigate('cores')}
              className="text-xs font-medium text-yellow-600 dark:text-yellow-400 hover:underline cursor-pointer"
            >
              {lang === 'fa' ? 'مدیریت' : 'Manage'}
            </button>
          </div>

          <div className="flex items-center justify-center py-2">
            <svg width="144" height="144" viewBox="0 0 144 144" className="-rotate-90">
              <circle
                cx="72"
                cy="72"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-zinc-100 dark:text-zinc-800"
                strokeWidth="16"
              />
              {topCores.map((core, idx) => {
                const seg = (core.activeConnections / totalCoreConns) * circumference;
                const dashOffset = -runningOffset;
                runningOffset += seg;
                return (
                  <circle
                    key={core.id}
                    cx="72"
                    cy="72"
                    r={radius}
                    fill="none"
                    stroke={RING_COLORS[idx % RING_COLORS.length]}
                    strokeWidth="16"
                    strokeDasharray={`${seg} ${circumference - seg}`}
                    strokeDashoffset={dashOffset}
                  />
                );
              })}
            </svg>
          </div>

          <div className="space-y-2">
            {topCores.map((core, idx) => {
              const pct = Math.round((core.activeConnections / totalCoreConns) * 100);
              return (
                <div key={core.id} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: RING_COLORS[idx % RING_COLORS.length] }}
                    />
                    <span className="truncate text-zinc-700 dark:text-zinc-300">{core.name}</span>
                  </div>
                  <span className="font-mono-tabular text-zinc-500 dark:text-zinc-400 shrink-0">
                    {core.activeConnections} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick 1-Click Specialized Server Launch */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {t(lang, 'dash_quickLaunch')}
          </h2>
          <button
            onClick={() => onNavigate('specialized')}
            className="text-xs font-medium text-yellow-600 dark:text-yellow-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'fa' ? 'تنظیمات روتینگ تخصصی' : 'Configure Routing Profiles'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {PRESET_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                onClick={() => onNavigate('wizard', card.id)}
                className="group text-start rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5 hover:border-yellow-400/70 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-900 text-yellow-500 dark:text-yellow-400 shrink-0 border border-zinc-200 dark:border-zinc-800">
                    <Icon className="h-5 w-5" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-yellow-400 transition-colors shrink-0" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {t(lang, card.titleKey)}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {t(lang, card.subKey)}
                </p>
                <p className="mt-3 text-xs font-mono-tabular text-zinc-500">
                  {card.coresLabel}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Real User Consumption Bars + Real Backend Audit Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {lang === 'fa' ? 'مصرف واقعی کاربران از دیتابیس (GB)' : 'Actual User Data Usage (GB)'}
            </h2>
            <span className="text-xs font-mono-tabular text-zinc-500">
              {hoveredUserIdx !== null && chartUsers[hoveredUserIdx]
                ? `${chartUsers[hoveredUserIdx].username}: ${chartUsers[hoveredUserIdx].usedTrafficGb} / ${chartUsers[hoveredUserIdx].dataLimitGb || '∞'} GB`
                : `${users.length} ${lang === 'fa' ? 'اکانت' : 'accounts'}`}
            </span>
          </div>

          <div className="mt-5 space-y-3">
            {chartUsers.map((u, idx) => {
              const usedW = Math.min(100, Math.round((u.usedTrafficGb / maxBarGb) * 100));
              const limitW = u.dataLimitGb
                ? Math.min(100, Math.round((u.dataLimitGb / maxBarGb) * 100))
                : 100;
              return (
                <div
                  key={u.id}
                  onMouseEnter={() => setHoveredUserIdx(idx)}
                  onMouseLeave={() => setHoveredUserIdx(null)}
                  className="space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-tabular font-medium text-zinc-800 dark:text-zinc-200">
                      {u.username}
                    </span>
                    <span className="font-mono-tabular text-zinc-500">
                      {u.usedTrafficGb.toFixed(1)} / {u.dataLimitGb === 0 ? '∞' : `${u.dataLimitGb} GB`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-900 overflow-hidden relative">
                    <div
                      className="absolute inset-y-0 start-0 rounded-full bg-zinc-300/60 dark:bg-zinc-700/50"
                      style={{ width: `${limitW}%` }}
                    />
                    <div
                      className="relative h-full rounded-full bg-yellow-400 transition-all"
                      style={{ width: `${Math.max(2, usedW)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {lang === 'fa' ? 'رویدادهای واقعی سرور و دیتابیس' : 'Real Server Audit Events'}
            </h2>
            <Globe className="h-4 w-4 text-yellow-500 dark:text-yellow-400" />
          </div>

          <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800/80 max-h-60 overflow-y-auto">
            {auditLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="py-2.5 text-xs space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular font-semibold text-yellow-600 dark:text-yellow-400">
                    {log.action}
                  </span>
                  <span className="font-mono-tabular text-zinc-400 text-[11px]">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-zinc-600 dark:text-zinc-400 truncate">{log.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
