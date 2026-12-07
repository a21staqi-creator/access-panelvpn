import React, { useState } from 'react';
import { Bot, Plus, UserCheck, X } from 'lucide-react';
import { t } from '../i18n/translations';
import { BillingPlan, LanguageCode, Reseller, SystemSettings } from '../types/vpn';

interface ResellersViewProps {
  lang: LanguageCode;
  resellers: Reseller[];
  plans: BillingPlan[];
  settings: SystemSettings;
  onUpdateResellers: (next: Reseller[]) => void;
  onUpdateSettings: (next: SystemSettings) => void;
}

export const ResellersView: React.FC<ResellersViewProps> = ({
  lang,
  resellers,
  plans,
  settings,
  onUpdateResellers,
  onUpdateSettings,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [telegramId, setTelegramId] = useState('');
  const [quotaGb, setQuotaGb] = useState(5000);
  const [maxUsers, setMaxUsers] = useState(200);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: Reseller = {
      id: `res-${Date.now()}`,
      name: name.trim(),
      username: name.trim().toLowerCase().replace(/\s+/g, '_'),
      telegramId: telegramId.trim() || '@reseller',
      trafficQuotaGb: quotaGb,
      trafficUsedGb: 0,
      maxUsers,
      activeUsers: 0,
      balanceUsd: 100,
      commissionPercent: 20,
      canCustomizeSub: true,
      status: 'active',
      note: lang === 'fa' ? 'نماینده جدید' : 'New reseller',
    };
    onUpdateResellers([item, ...resellers]);
    setShowAdd(false);
    setName('');
    setTelegramId('');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {t(lang, 'res_title')}
          </h1>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 text-sm font-medium text-zinc-950 font-semibold hover:bg-yellow-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>{t(lang, 'res_addReseller')}</span>
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">{t(lang, 'res_addReseller')}</h2>
            <button type="button" onClick={() => setShowAdd(false)} className="cursor-pointer">
              <X className="h-4 w-4 text-zinc-400" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'fa' ? 'نام نماینده' : 'Reseller Name'}
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
            />
            <input
              value={telegramId}
              onChange={(e) => setTelegramId(e.target.value)}
              placeholder="@TelegramID"
              dir="ltr"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
            />
            <input
              type="number"
              value={quotaGb}
              onChange={(e) => setQuotaGb(Number(e.target.value) || 1000)}
              placeholder="Quota GB"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
            />
            <input
              type="number"
              value={maxUsers}
              onChange={(e) => setMaxUsers(Number(e.target.value) || 100)}
              placeholder="Max Users"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="rounded-lg bg-yellow-400 px-4 py-2 text-xs font-medium text-zinc-950 font-semibold hover:bg-yellow-300 cursor-pointer"
            >
              {t(lang, 'save')}
            </button>
          </div>
        </form>
      )}

      {/* Reseller Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {resellers.map((res) => {
          const pct = Math.min(100, Math.round((res.trafficUsedGb / res.trafficQuotaGb) * 100));
          return (
            <div
              key={res.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5 space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {res.name}
                    </h3>
                    <p className="text-xs text-zinc-500 font-mono-tabular">
                      {res.username} · {res.telegramId}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono-tabular font-semibold text-yellow-600 dark:text-yellow-400">
                  ${res.balanceUsd.toFixed(2)}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono-tabular text-zinc-500">
                  <span>
                    {res.trafficUsedGb} / {res.trafficQuotaGb} GB
                  </span>
                  <span>
                    {res.activeUsers} / {res.maxUsers} {lang === 'fa' ? 'کاربر' : 'users'}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <span className="text-zinc-500">{res.note}</span>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={res.canCustomizeSub}
                    onChange={(e) =>
                      onUpdateResellers(
                        resellers.map((r) =>
                          r.id === res.id ? { ...r, canCustomizeSub: e.target.checked } : r
                        )
                      )
                    }
                    className="h-3.5 w-3.5 rounded accent-yellow-400"
                  />
                  <span>{lang === 'fa' ? 'دسترسی شخصی‌سازی ساب' : 'Custom Sub Access'}</span>
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {/* Plans & Telegram Bot */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {t(lang, 'res_plansTitle')}
          </h2>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {plans.map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-medium text-zinc-900 dark:text-zinc-100">{p.name}</div>
                  <div className="text-zinc-500 font-mono-tabular">
                    {p.trafficGb === 0 ? t(lang, 'wiz_unlimited') : `${p.trafficGb} GB`} ·{' '}
                    {p.durationDays} {t(lang, 'days')} · {p.maxDevices} {t(lang, 'devices')}
                  </div>
                </div>
                <div className="text-end font-mono-tabular">
                  <div className="font-semibold text-yellow-600 dark:text-yellow-400">
                    {p.priceIrrToman.toLocaleString()} {lang === 'fa' ? 'تومان' : 'IRT'}
                  </div>
                  <div className="text-zinc-400">${p.priceUsd}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {t(lang, 'res_botTitle')}
              </h2>
            </div>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={settings.telegramBotEnabled}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, telegramBotEnabled: e.target.checked })
                }
                className="h-4 w-4 rounded accent-yellow-400"
              />
              <span>{t(lang, 'cores_enabled')}</span>
            </label>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">Bot Token</label>
              <input
                type="text"
                value={settings.telegramBotToken}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, telegramBotToken: e.target.value })
                }
                dir="ltr"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Admin Chat ID</label>
                <input
                  type="text"
                  value={settings.telegramAdminChatId}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, telegramAdminChatId: e.target.value })
                  }
                  dir="ltr"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Force Join Channel</label>
                <input
                  type="text"
                  value={settings.telegramChannelRequired}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, telegramChannelRequired: e.target.value })
                  }
                  dir="ltr"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  {lang === 'fa' ? 'شماره کارت بانکی فروش خودکار' : 'Bank Card Number'}
                </label>
                <input
                  type="text"
                  value={settings.paymentCardNumber}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, paymentCardNumber: e.target.value })
                  }
                  dir="ltr"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">USDT TRC-20 Wallet</label>
                <input
                  type="text"
                  value={settings.paymentUsdtTrc20}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, paymentUsdtTrc20: e.target.value })
                  }
                  dir="ltr"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
