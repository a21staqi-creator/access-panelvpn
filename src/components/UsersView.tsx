import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatLocalizedDate, t } from '../i18n/translations';
import {
  LanguageCode,
  ServerPresetId,
  SystemSettings,
  TrafficResetStrategy,
  UserStatus,
  VpnUser,
} from '../types/vpn';
import { buildUserSubscriptionUrl, generateSubToken } from '../utils/configGenerators';

interface UsersViewProps {
  lang: LanguageCode;
  users: VpnUser[];
  settings: SystemSettings;
  showJalaliDate: boolean;
  onUpdateUsers: (next: VpnUser[]) => void;
  onOpenWizard: () => void;
  onPreviewUserSub: (user: VpnUser) => void;
}

const PRESET_LABELS: Record<ServerPresetId, string> = {
  gaming: 'preset_gaming_title',
  instagram: 'preset_instagram_title',
  youtube: 'preset_youtube_title',
  ai_trade: 'preset_ai_title',
  anti_censor: 'preset_anticensor_title',
  download: 'preset_download_title',
};

export const UsersView: React.FC<UsersViewProps> = ({
  lang,
  users,
  settings,
  showJalaliDate,
  onUpdateUsers,
  onOpenWizard,
  onPreviewUserSub,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'all'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [drawerUserId, setDrawerUserId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.emailNote.toLowerCase().includes(q) ||
        u.subToken.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter]);

  const drawerUser = useMemo(
    () => users.find((u) => u.id === drawerUserId) ?? null,
    [users, drawerUserId]
  );

  const handleCopySub = (user: VpnUser) => {
    const url = buildUserSubscriptionUrl(user, settings);
    navigator.clipboard.writeText(url);
    setCopiedId(user.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleResetTraffic = (id: string) => {
    onUpdateUsers(
      users.map((u) =>
        u.id === id ? { ...u, usedTrafficGb: 0, status: u.status === 'limited' ? 'active' : u.status } : u
      )
    );
  };

  const handleRevokeSub = (id: string) => {
    onUpdateUsers(users.map((u) => (u.id === id ? { ...u, subToken: generateSubToken() } : u)));
  };

  const handleDelete = (id: string) => {
    onUpdateUsers(users.filter((u) => u.id !== id));
    if (drawerUserId === id) setDrawerUserId(null);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkAddDays = (days: number) => {
    onUpdateUsers(
      users.map((u) => {
        if (!selectedIds.includes(u.id)) return u;
        const d = new Date(u.expireAt);
        d.setDate(d.getDate() + days);
        return {
          ...u,
          expireAt: d.toISOString(),
          status: u.status === 'expired' ? 'active' : u.status,
        };
      })
    );
    setSelectedIds([]);
  };

  const handleBulkAddTraffic = (gb: number) => {
    onUpdateUsers(
      users.map((u) =>
        selectedIds.includes(u.id) && u.dataLimitGb > 0
          ? {
              ...u,
              dataLimitGb: u.dataLimitGb + gb,
              status: u.status === 'limited' ? 'active' : u.status,
            }
          : u
      )
    );
    setSelectedIds([]);
  };

  const handleBulkDelete = () => {
    onUpdateUsers(users.filter((u) => !selectedIds.includes(u.id)));
    setSelectedIds([]);
  };

  const statusColor = (status: UserStatus) => {
    switch (status) {
      case 'active':
        return 'text-yellow-600 dark:text-yellow-400';
      case 'limited':
        return 'text-amber-600 dark:text-amber-400';
      case 'expired':
      case 'disabled':
        return 'text-rose-600 dark:text-rose-400';
      case 'on_hold':
        return 'text-sky-600 dark:text-sky-400';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {t(lang, 'users_title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 font-mono-tabular">
            {users.length} {lang === 'fa' ? 'کاربر ثبت‌شده' : 'registered accounts'} ·{' '}
            {users.filter((u) => u.status === 'active').length} {t(lang, 'active')}
          </p>
        </div>
        <button
          onClick={onOpenWizard}
          className="inline-flex items-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-yellow-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>{t(lang, 'cta_quickCreate')}</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'users_search')}
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] ps-9 pe-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-yellow-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          {(
            [
              ['all', 'users_filterAll'],
              ['active', 'users_filterActive'],
              ['limited', 'users_filterLimited'],
              ['expired', 'users_filterExpired'],
              ['on_hold', 'users_filterOnHold'],
            ] as const
          ).map(([val, key]) => (
            <button
              key={val}
              onClick={() => setStatusFilter(val)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === val
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {t(lang, key)}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="rounded-xl border border-yellow-400/40 bg-yellow-400/8 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-medium text-yellow-700 dark:text-yellow-300 font-mono-tabular">
            {selectedIds.length} {lang === 'fa' ? 'کاربر انتخاب شده' : 'selected'}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleBulkAddDays(30)}
              className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {lang === 'fa' ? '+۳۰ روز تمدید' : '+30 Days'}
            </button>
            <button
              onClick={() => handleBulkAddTraffic(50)}
              className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {lang === 'fa' ? '+۵۰ گیگابایت حجم' : '+50 GB Data'}
            </button>
            <button
              onClick={handleBulkDelete}
              className="rounded-md bg-rose-600 px-3 py-1.5 font-medium text-white hover:bg-rose-500 cursor-pointer"
            >
              {t(lang, 'users_delete')}
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {lang === 'fa'
                ? 'کاربری با این مشخصات پیدا نشد.'
                : 'No users matched your current filter.'}
            </p>
            <button
              onClick={onOpenWizard}
              className="inline-flex items-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-yellow-300 cursor-pointer"
            >
              {t(lang, 'cta_quickCreate')}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
                  <th className="py-3 px-4 w-8">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === filtered.length && filtered.length > 0}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? filtered.map((u) => u.id) : [])
                      }
                      className="h-4 w-4 rounded border-zinc-300 accent-yellow-400"
                    />
                  </th>
                  <th className="py-3 px-4 font-medium text-start">{t(lang, 'users_colUser')}</th>
                  <th className="py-3 px-4 font-medium text-start">{t(lang, 'users_colPreset')}</th>
                  <th className="py-3 px-4 font-medium text-start">{t(lang, 'users_colCores')}</th>
                  <th className="py-3 px-4 font-medium text-start">{t(lang, 'users_colTraffic')}</th>
                  <th className="py-3 px-4 font-medium text-start">{t(lang, 'users_colExpire')}</th>
                  <th className="py-3 px-4 font-medium text-start">{t(lang, 'users_colStatus')}</th>
                  <th className="py-3 px-4 font-medium text-end">{t(lang, 'users_colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
                {filtered.map((user) => {
                  const pct =
                    user.dataLimitGb === 0
                      ? 12
                      : Math.min(100, Math.round((user.usedTrafficGb / user.dataLimitGb) * 100));
                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(user.id)}
                          onChange={() => toggleSelect(user.id)}
                          className="h-4 w-4 rounded border-zinc-300 accent-yellow-400"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => setDrawerUserId(user.id)}
                          className="text-start hover:underline cursor-pointer"
                        >
                          <div className="font-medium text-zinc-900 dark:text-zinc-100 font-mono-tabular">
                            {user.username}
                          </div>
                        </button>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                          {user.emailNote} · {user.onlineDevices}/{user.maxDevices}{' '}
                          {t(lang, 'devices')}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-700 dark:text-zinc-300">
                        {t(lang, PRESET_LABELS[user.preset])}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono-tabular text-zinc-600 dark:text-zinc-400">
                        {user.cores.join(' · ')}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-xs font-mono-tabular text-zinc-700 dark:text-zinc-300">
                          {user.usedTrafficGb.toFixed(1)} /{' '}
                          {user.dataLimitGb === 0 ? '∞' : `${user.dataLimitGb} GB`}
                        </div>
                        <div className="mt-1.5 h-1.5 w-28 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              pct >= 95 ? 'bg-rose-500' : pct >= 75 ? 'bg-amber-500' : 'bg-yellow-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono-tabular text-zinc-600 dark:text-zinc-400">
                        {user.onHold
                          ? `${user.onHoldDays} ${t(lang, 'days')} (${t(lang, 'on_hold')})`
                          : formatLocalizedDate(user.expireAt, lang, showJalaliDate)}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-medium ${statusColor(user.status)}`}>
                          {t(lang, user.status)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setDrawerUserId(user.id)}
                            className="rounded-md p-1.5 text-zinc-500 hover:text-yellow-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                            title={lang === 'fa' ? 'ویرایش و جزئیات' : 'Edit & Inspect'}
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onPreviewUserSub(user)}
                            className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 px-2 py-1 text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                            title={t(lang, 'users_viewSub')}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>{t(lang, 'users_viewSub')}</span>
                          </button>
                          <button
                            onClick={() => handleCopySub(user)}
                            className="rounded-md p-1.5 text-zinc-500 hover:text-yellow-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                            title={t(lang, 'wiz_copySub')}
                          >
                            {copiedId === user.id ? (
                              <Check className="h-3.5 w-3.5 text-yellow-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            onClick={() => handleResetTraffic(user.id)}
                            className="rounded-md p-1.5 text-zinc-500 hover:text-sky-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                            title={t(lang, 'users_resetTraffic')}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleRevokeSub(user.id)}
                            className="rounded-md p-1.5 text-zinc-500 hover:text-amber-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                            title={t(lang, 'users_revokeSub')}
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(user.id)}
                            className="rounded-md p-1.5 text-zinc-500 hover:text-rose-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                            title={t(lang, 'users_delete')}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User Inspector Slide-Over Drawer */}
      {drawerUser && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55">
          <div className="w-full max-w-md bg-white dark:bg-[#0D0D10] h-full border-s border-zinc-200 dark:border-zinc-800 p-6 overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
              <div>
                <h2 className="text-lg font-semibold font-mono-tabular">{drawerUser.username}</h2>
                <p className="text-xs text-zinc-500 font-mono-tabular">{drawerUser.uuid}</p>
              </div>
              <button
                onClick={() => setDrawerUserId(null)}
                className="rounded-lg p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50 dark:bg-zinc-900/50">
              <div className="rounded-lg bg-white p-3 border border-zinc-200">
                <QRCodeSVG value={buildUserSubscriptionUrl(drawerUser, settings)} size={140} />
              </div>
              <button
                onClick={() => onPreviewUserSub(drawerUser)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-yellow-300 cursor-pointer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{t(lang, 'wiz_openSubPreview')}</span>
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'حجم مجاز (GB - صفر=نامحدود)' : 'Data Limit (GB)'}
                  </label>
                  <input
                    type="number"
                    value={drawerUser.dataLimitGb}
                    onChange={(e) =>
                      onUpdateUsers(
                        users.map((u) =>
                          u.id === drawerUser.id
                            ? { ...u, dataLimitGb: Math.max(0, Number(e.target.value) || 0) }
                            : u
                        )
                      )
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'تعداد دستگاه مجاز' : 'Max Devices'}
                  </label>
                  <input
                    type="number"
                    value={drawerUser.maxDevices}
                    onChange={(e) =>
                      onUpdateUsers(
                        users.map((u) =>
                          u.id === drawerUser.id
                            ? { ...u, maxDevices: Math.max(1, Number(e.target.value) || 1) }
                            : u
                        )
                      )
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  {lang === 'fa' ? 'استراتژی ریست دوره‌ای حجم' : 'Traffic Reset Strategy'}
                </label>
                <select
                  value={drawerUser.trafficResetStrategy}
                  onChange={(e) =>
                    onUpdateUsers(
                      users.map((u) =>
                        u.id === drawerUser.id
                          ? { ...u, trafficResetStrategy: e.target.value as TrafficResetStrategy }
                          : u
                      )
                    )
                  }
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                >
                  <option value="no_reset">{lang === 'fa' ? 'بدون ریست' : 'No Reset'}</option>
                  <option value="day">{lang === 'fa' ? 'روزانه' : 'Daily'}</option>
                  <option value="week">{lang === 'fa' ? 'هفتگی' : 'Weekly'}</option>
                  <option value="month">{lang === 'fa' ? 'ماهانه' : 'Monthly'}</option>
                  <option value="year">{lang === 'fa' ? 'سالانه' : 'Yearly'}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  {lang === 'fa' ? 'وضعیت کاربر' : 'Account Status'}
                </label>
                <select
                  value={drawerUser.status}
                  onChange={(e) =>
                    onUpdateUsers(
                      users.map((u) =>
                        u.id === drawerUser.id ? { ...u, status: e.target.value as UserStatus } : u
                      )
                    )
                  }
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                >
                  <option value="active">{t(lang, 'active')}</option>
                  <option value="disabled">{t(lang, 'disabled')}</option>
                  <option value="on_hold">{t(lang, 'on_hold')}</option>
                  <option value="limited">{t(lang, 'limited')}</option>
                  <option value="expired">{t(lang, 'expired')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  {lang === 'fa' ? 'یادداشت ادمین' : 'Admin Note'}
                </label>
                <input
                  type="text"
                  value={drawerUser.emailNote}
                  onChange={(e) =>
                    onUpdateUsers(
                      users.map((u) =>
                        u.id === drawerUser.id ? { ...u, emailNote: e.target.value } : u
                      )
                    )
                  }
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
