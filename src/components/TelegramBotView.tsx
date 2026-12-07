import React, { useState } from 'react';
import {
  Bot,
  Check,
  CreditCard,
  Gift,
  Link2,
  Megaphone,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { t } from '../i18n/translations';
import {
  BillingPlan,
  BotOrder,
  LanguageCode,
  ShopBotConfig,
  SystemSettings,
  VpnUser,
} from '../types/vpn';

interface TelegramBotViewProps {
  lang: LanguageCode;
  botConfig: ShopBotConfig;
  settings: SystemSettings;
  plans: BillingPlan[];
  onUpdateBotConfig: (next: ShopBotConfig) => void;
  onUpdateSettings: (next: SystemSettings) => void;
  onUserProvisioned: (user: VpnUser) => void;
}

type BotTab = 'connection' | 'payments' | 'orders';

export const TelegramBotView: React.FC<TelegramBotViewProps> = ({
  lang,
  botConfig,
  settings,
  plans,
  onUpdateBotConfig,
  onUpdateSettings,
  onUserProvisioned,
}) => {
  const [tab, setTab] = useState<BotTab>('connection');
  const [apiStatus, setApiStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [loadingAction, setLoadingAction] = useState(false);

  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoPercent, setNewPromoPercent] = useState(15);
  const [broadcastText, setBroadcastText] = useState('');

  // Interactive Bot Simulator State
  const [simScreen, setSimScreen] = useState<'home' | 'plans' | 'test_result' | 'wallet' | 'order_sent'>('home');
  const [simOutput, setSimOutput] = useState<string>('');

  const handleTestConnection = async () => {
    setLoadingAction(true);
    setApiStatus(null);
    try {
      const res = await fetch('/api/bot/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: settings.telegramBotToken }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setApiStatus({ ok: false, text: data.error || 'خطا در اتصال به تلگرام' });
      } else {
        onUpdateBotConfig({ ...botConfig, botUsername: `@${data.bot.username}` });
        setApiStatus({
          ok: true,
          text:
            lang === 'fa'
              ? `اتصال واقعی برقرار شد: @${data.bot.username}`
              : `Connected to @${data.bot.username}`,
        });
      }
    } catch {
      setApiStatus({ ok: false, text: 'Network error' });
    } finally {
      setLoadingAction(false);
    }
  };

  const handleRegisterWebhook = async () => {
    setLoadingAction(true);
    setApiStatus(null);
    try {
      const res = await fetch('/api/bot/set-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: settings.telegramBotToken,
          webhookUrl: `https://${settings.panelDomain}/api/bot/webhook`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setApiStatus({ ok: false, text: data.error || 'خطا در ثبت Webhook' });
      } else {
        onUpdateBotConfig({ ...botConfig, webhookRegistered: true });
        setApiStatus({
          ok: true,
          text:
            lang === 'fa'
              ? `وب‌هوک روی ${data.webhookUrl} ثبت شد`
              : `Webhook active at ${data.webhookUrl}`,
        });
      }
    } catch {
      setApiStatus({ ok: false, text: 'Webhook setup failed' });
    } finally {
      setLoadingAction(false);
    }
  };

  const handleAddPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoCode.trim()) return;
    onUpdateBotConfig({
      ...botConfig,
      promoCodes: [
        ...botConfig.promoCodes,
        {
          id: `prm-${Date.now()}`,
          code: newPromoCode.trim().toUpperCase(),
          discountPercent: newPromoPercent,
          maxUses: 100,
          usedCount: 0,
          active: true,
        },
      ],
    });
    setNewPromoCode('');
  };

  const handleApproveOrder = async (orderId: string) => {
    const res = await fetch(`/api/bot/orders/${orderId}/approve`, { method: 'POST' });
    const data = await res.json();
    if (res.ok && data.ok) {
      onUserProvisioned(data.user);
      onUpdateBotConfig({
        ...botConfig,
        orders: botConfig.orders.map((o) => (o.id === orderId ? data.order : o)),
      });
    }
  };

  const handleRejectOrder = async (orderId: string) => {
    const res = await fetch(`/api/bot/orders/${orderId}/reject`, { method: 'POST' });
    const data = await res.json();
    if (res.ok && data.ok) {
      onUpdateBotConfig({ ...botConfig, orders: data.orders });
    }
  };

  const handleSimulateOrder = async (plan: BillingPlan) => {
    const res = await fetch('/api/bot/orders/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        planId: plan.id,
        telegramUsername: 'customer_vip',
        receiptNote: `فیش کارت به کارت برای ${plan.name}`,
      }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      onUpdateBotConfig({
        ...botConfig,
        orders: [data.order as BotOrder, ...botConfig.orders],
      });
      setSimOutput(
        `سفارش #${data.order.id.slice(-5)} ثبت شد (${plan.priceIrrToman.toLocaleString()} تومان). در تب سفارش‌ها می‌توانید با یک کلیک تایید کنید تا کانفیگ ساخته شود.`
      );
      setSimScreen('order_sent');
      setTab('orders');
    }
  };

  const handleSimulateTestAccount = async () => {
    const res = await fetch('/api/bot/test-provision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ telegramUsername: 'tg_tester' }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      onUserProvisioned(data.user);
      setSimOutput(
        `اکانت تست واقعی ساخته شد!\nنام کاربری: ${data.user.username}\nلینک ساب: https://${settings.subDomain}/api/sub/${data.user.subToken}`
      );
      setSimScreen('test_result');
    }
  };

  const handleBroadcast = async () => {
    if (!broadcastText.trim()) return;
    const res = await fetch('/api/bot/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: broadcastText }),
    });
    const data = await res.json();
    if (res.ok) {
      setApiStatus({
        ok: true,
        text:
          lang === 'fa'
            ? `پیام همگانی برای ${data.delivered} کاربر تلگرام ارسال و ثبت شد.`
            : `Broadcast queued/delivered to ${data.delivered} users.`,
      });
      setBroadcastText('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {t(lang, 'nav_bot')}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl">
            {lang === 'fa'
              ? 'ربات فروشگاهی کامل تلگرام (الهام‌گرفته از میرزا پرو و ویزویز): فروش خودکار، کارت‌به‌کارت، زرین‌پال و زیبال، کریپتو، اکانت تست ضدتقلب، کیف پول، کد تخفیف و تایید آنی سفارش'
              : 'Full-featured Telegram VPN Storefront Bot: automated sales, card-to-card receipt approval, Zarinpal/Zibal/Crypto gateways, anti-abuse test accounts, wallet, referral & promo codes'}
          </p>
        </div>

        <label className="inline-flex items-center gap-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] px-4 py-2 text-xs font-medium cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={botConfig.enabled}
            onChange={(e) => onUpdateBotConfig({ ...botConfig, enabled: e.target.checked })}
            className="h-4 w-4 rounded text-yellow-400 focus:ring-yellow-400"
          />
          <span>{botConfig.enabled ? t(lang, 'cores_enabled') : t(lang, 'cores_disabled')}</span>
        </label>
      </div>

      {apiStatus && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            apiStatus.ok
              ? 'border-lime-400/40 bg-lime-400/10 text-lime-700 dark:text-lime-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {apiStatus.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Main Bot Configuration */}
        <div className="xl:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-6">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            {(
              [
                ['connection', lang === 'fa' ? 'اتصال، تست و قوانین' : 'Bot & Rules'],
                ['payments', lang === 'fa' ? 'درگاه‌ها و کد تخفیف' : 'Payments & Promos'],
                ['orders', lang === 'fa' ? `سفارش‌ها و همگانی (${botConfig.orders.length})` : `Orders (${botConfig.orders.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  tab === id
                    ? 'bg-yellow-400 text-zinc-950 font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'connection' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-zinc-500 mb-1.5">
                    Telegram Bot Token (@BotFather)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={settings.telegramBotToken}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, telegramBotToken: e.target.value })
                      }
                      dir="ltr"
                      className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-3 py-2 text-xs font-mono-tabular"
                    />
                    <button
                      onClick={handleTestConnection}
                      disabled={loadingAction}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-yellow-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-yellow-300 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Bot className="h-3.5 w-3.5" />
                      <span>{lang === 'fa' ? 'تست اتصال واقعی' : 'Test Bot'}</span>
                    </button>
                    <button
                      onClick={handleRegisterWebhook}
                      disabled={loadingAction}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>{lang === 'fa' ? 'ثبت Webhook' : 'Set Webhook'}</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'آیدی کانال قفل اجباری' : 'Force-Join Channel'}
                  </label>
                  <input
                    type="text"
                    value={botConfig.forceJoinChannel}
                    onChange={(e) =>
                      onUpdateBotConfig({ ...botConfig, forceJoinChannel: e.target.value })
                    }
                    dir="ltr"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>

                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'پیشوند نام‌گذاری کانفیگ‌ها' : 'Config Username Prefix'}
                  </label>
                  <input
                    type="text"
                    value={botConfig.configPrefix}
                    onChange={(e) =>
                      onUpdateBotConfig({ ...botConfig, configPrefix: e.target.value })
                    }
                    dir="ltr"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>

                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'حجم اکانت تست رایگان (MB)' : 'Free Test Quota (MB)'}
                  </label>
                  <input
                    type="number"
                    value={botConfig.testAccountMb}
                    onChange={(e) =>
                      onUpdateBotConfig({
                        ...botConfig,
                        testAccountMb: Number(e.target.value) || 500,
                      })
                    }
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>

                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'پورسانت زیرمجموعه‌گیری (%)' : 'Referral Commission (%)'}
                  </label>
                  <input
                    type="number"
                    value={botConfig.referralPercent}
                    onChange={(e) =>
                      onUpdateBotConfig({
                        ...botConfig,
                        referralPercent: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  {lang === 'fa' ? 'پیام خوش‌آمدگویی ربات (/start)' : 'Welcome Message (/start)'}
                </label>
                <textarea
                  rows={3}
                  value={botConfig.welcomeMessage}
                  onChange={(e) =>
                    onUpdateBotConfig({ ...botConfig, welcomeMessage: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-3 py-2 text-xs leading-relaxed"
                />
              </div>

              <div className="flex flex-wrap gap-5 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={botConfig.forceJoinEnabled}
                    onChange={(e) =>
                      onUpdateBotConfig({ ...botConfig, forceJoinEnabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded text-yellow-400"
                  />
                  <span>{lang === 'fa' ? 'عضویت اجباری در کانال' : 'Force Join Channel'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={botConfig.testAccountEnabled}
                    onChange={(e) =>
                      onUpdateBotConfig({ ...botConfig, testAccountEnabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded text-yellow-400"
                  />
                  <span>{lang === 'fa' ? 'اکانت تست رایگان (ضدتقلب)' : 'Anti-Abuse Free Test'}</span>
                </label>
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-5">
              {/* Card to Card */}
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <CreditCard className="h-4 w-4 text-yellow-400" />
                    <span>{lang === 'fa' ? 'پرداخت کارت‌به‌کارت هوشمند' : 'Card-to-Card Receipt Flow'}</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={botConfig.cardToCardEnabled}
                    onChange={(e) =>
                      onUpdateBotConfig({ ...botConfig, cardToCardEnabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded text-yellow-400"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={settings.paymentCardNumber}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, paymentCardNumber: e.target.value })
                    }
                    placeholder="6037-xxxx-xxxx-xxxx"
                    dir="ltr"
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-3 py-2 text-xs font-mono-tabular"
                  />
                  <input
                    type="text"
                    value={botConfig.cardHolderName}
                    onChange={(e) =>
                      onUpdateBotConfig({ ...botConfig, cardHolderName: e.target.value })
                    }
                    placeholder={lang === 'fa' ? 'نام صاحب حساب' : 'Card Holder'}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Iranian & Crypto Gateways */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                  <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                    <span>{lang === 'fa' ? 'زرین‌پال' : 'Zarinpal'}</span>
                    <input
                      type="checkbox"
                      checked={botConfig.zarinpalEnabled}
                      onChange={(e) =>
                        onUpdateBotConfig({ ...botConfig, zarinpalEnabled: e.target.checked })
                      }
                      className="h-4 w-4 rounded text-yellow-400"
                    />
                  </label>
                  <input
                    type="text"
                    value={botConfig.zarinpalMerchantId}
                    onChange={(e) =>
                      onUpdateBotConfig({ ...botConfig, zarinpalMerchantId: e.target.value })
                    }
                    placeholder="Merchant ID"
                    dir="ltr"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-2.5 py-1.5 text-xs font-mono-tabular"
                  />
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                  <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                    <span>{lang === 'fa' ? 'زیبال' : 'Zibal'}</span>
                    <input
                      type="checkbox"
                      checked={botConfig.zibalEnabled}
                      onChange={(e) =>
                        onUpdateBotConfig({ ...botConfig, zibalEnabled: e.target.checked })
                      }
                      className="h-4 w-4 rounded text-yellow-400"
                    />
                  </label>
                  <input
                    type="text"
                    value={botConfig.zibalMerchantId}
                    onChange={(e) =>
                      onUpdateBotConfig({ ...botConfig, zibalMerchantId: e.target.value })
                    }
                    placeholder="Merchant ID"
                    dir="ltr"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-2.5 py-1.5 text-xs font-mono-tabular"
                  />
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                  <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                    <span>NowPayments (Crypto)</span>
                    <input
                      type="checkbox"
                      checked={botConfig.nowPaymentsEnabled}
                      onChange={(e) =>
                        onUpdateBotConfig({ ...botConfig, nowPaymentsEnabled: e.target.checked })
                      }
                      className="h-4 w-4 rounded text-yellow-400"
                    />
                  </label>
                  <input
                    type="text"
                    value={botConfig.nowPaymentsApiKey}
                    onChange={(e) =>
                      onUpdateBotConfig({ ...botConfig, nowPaymentsApiKey: e.target.value })
                    }
                    placeholder="API Key"
                    dir="ltr"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-2.5 py-1.5 text-xs font-mono-tabular"
                  />
                </div>
              </div>

              {/* Promo Codes */}
              <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Gift className="h-4 w-4 text-yellow-400" />
                  <span>{lang === 'fa' ? 'کدهای تخفیف فروشگاهی' : 'Discount Promo Codes'}</span>
                </div>
                <form onSubmit={handleAddPromo} className="flex gap-2">
                  <input
                    value={newPromoCode}
                    onChange={(e) => setNewPromoCode(e.target.value)}
                    placeholder="LIMOO50"
                    dir="ltr"
                    className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-3 py-1.5 text-xs font-mono-tabular"
                  />
                  <input
                    type="number"
                    value={newPromoPercent}
                    onChange={(e) => setNewPromoPercent(Number(e.target.value) || 10)}
                    className="w-20 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-2.5 py-1.5 text-xs font-mono-tabular"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-yellow-300 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t(lang, 'save')}</span>
                  </button>
                </form>

                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {botConfig.promoCodes.map((p) => (
                    <div key={p.id} className="py-2 flex items-center justify-between text-xs">
                      <span className="font-mono-tabular font-semibold text-yellow-500">
                        {p.code} · {p.discountPercent}%
                      </span>
                      <button
                        onClick={() =>
                          onUpdateBotConfig({
                            ...botConfig,
                            promoCodes: botConfig.promoCodes.filter((item) => item.id !== p.id),
                          })
                        }
                        className="text-zinc-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-5">
              {/* Orders Queue */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                  {lang === 'fa' ? 'صف سفارش‌ها و تایید رسید بانکی' : 'Pending Orders & Receipts'}
                </div>

                {botConfig.orders.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-6 text-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
                    {lang === 'fa'
                      ? 'هنوز سفارشی ثبت نشده است. از ربات شبیه‌ساز کنار صفحه یک خرید تستی بزنید.'
                      : 'No bot orders yet. Try creating a test order in the interactive bot preview.'}
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {botConfig.orders.map((ord) => (
                      <div key={ord.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                            @{ord.telegramUsername} · {ord.planName}
                          </div>
                          <div className="text-zinc-500 font-mono-tabular">
                            {ord.amountToman.toLocaleString()} {lang === 'fa' ? 'تومان' : 'IRT'} ·{' '}
                            {ord.receiptNote}
                          </div>
                        </div>

                        {ord.status === 'pending' ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleApproveOrder(ord.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-yellow-400 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-yellow-300 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{lang === 'fa' ? 'تایید و ساخت وی‌پی‌ان' : 'Approve'}</span>
                            </button>
                            <button
                              onClick={() => handleRejectOrder(ord.id)}
                              className="rounded-lg border border-zinc-300 dark:border-zinc-700 p-1.5 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`font-semibold ${
                              ord.status === 'approved' ? 'text-lime-500' : 'text-rose-500'
                            }`}
                          >
                            {ord.status === 'approved'
                              ? lang === 'fa'
                                ? 'تایید و تحویل شد'
                                : 'Approved'
                              : lang === 'fa'
                                ? 'رد شد'
                                : 'Rejected'}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Broadcast */}
              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Megaphone className="h-4 w-4 text-yellow-400" />
                  <span>{lang === 'fa' ? 'ارسال پیام همگانی به کل مشتریان ربات' : 'Broadcast to Bot Users'}</span>
                </div>
                <textarea
                  rows={2}
                  value={broadcastText}
                  onChange={(e) => setBroadcastText(e.target.value)}
                  placeholder={lang === 'fa' ? 'متن اطلاعیه یا تخفیف همگانی...' : 'Announcement message...'}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] px-3 py-2 text-xs"
                />
                <button
                  onClick={handleBroadcast}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-yellow-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-yellow-300 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{lang === 'fa' ? 'ارسال همگانی' : 'Send Broadcast'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Telegram Customer Flow Preview */}
        <div className="xl:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between bg-[#111115]">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-yellow-400 text-zinc-950 flex items-center justify-center font-bold text-xs">
                A
              </div>
              <div>
                <div className="text-xs font-semibold">{botConfig.botUsername}</div>
                <div className="text-[11px] text-zinc-400">
                  {lang === 'fa' ? 'پیش‌نمایش زنده جریان خرید مشتری' : 'Interactive Storefront Flow'}
                </div>
              </div>
            </div>
            <button
              onClick={() => setSimScreen('home')}
              className="text-xs text-yellow-400 hover:underline cursor-pointer"
            >
              /start
            </button>
          </div>

          <div className="p-5 space-y-4 min-h-[380px] flex flex-col justify-between">
            <div className="space-y-3">
              <div className="rounded-2xl rounded-ts-none bg-[#18181E] border border-zinc-800 p-4 text-xs leading-relaxed whitespace-pre-line">
                {simScreen === 'home' && botConfig.welcomeMessage}
                {simScreen === 'plans' &&
                  (lang === 'fa'
                    ? 'پلن مورد نظر خود را انتخاب کنید تا سفارش ثبت شود:'
                    : 'Choose a package to place an instant order:')}
                {simScreen === 'wallet' &&
                  `موجودی کیف پول: ۰ تومان\nپورسانت دعوت از دوستان: ${botConfig.referralPercent}%\nلینک دعوت:\nhttps://t.me/${botConfig.botUsername.replace('@', '')}?start=ref_demo`}
                {(simScreen === 'test_result' || simScreen === 'order_sent') && simOutput}
              </div>

              {simScreen === 'home' && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() => setSimScreen('plans')}
                    className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-yellow-400 px-3 py-2.5 font-semibold text-zinc-950 hover:bg-yellow-300 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{lang === 'fa' ? 'خرید سرویس (گیم / اینستا / یوتیوب)' : 'Buy VPN Plan'}</span>
                  </button>
                  <button
                    onClick={handleSimulateTestAccount}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#18181E] border border-zinc-800 px-3 py-2.5 hover:border-yellow-400/50 cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-yellow-400" />
                    <span>{lang === 'fa' ? 'دریافت تست رایگان' : 'Free Test'}</span>
                  </button>
                  <button
                    onClick={() => setSimScreen('wallet')}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#18181E] border border-zinc-800 px-3 py-2.5 hover:border-yellow-400/50 cursor-pointer"
                  >
                    <Wallet className="h-3.5 w-3.5 text-lime-300" />
                    <span>{lang === 'fa' ? 'کیف پول و زیرمجموعه' : 'Wallet & Invite'}</span>
                  </button>
                </div>
              )}

              {simScreen === 'plans' && (
                <div className="space-y-2 text-xs">
                  {plans.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleSimulateOrder(p)}
                      className="w-full flex items-center justify-between rounded-xl bg-[#18181E] border border-zinc-800 px-3.5 py-2.5 hover:border-yellow-400 cursor-pointer"
                    >
                      <span className="font-medium">{p.name}</span>
                      <span className="font-mono-tabular text-yellow-400">
                        {p.priceIrrToman.toLocaleString()} T
                      </span>
                    </button>
                  ))}
                  <button
                    onClick={() => setSimScreen('home')}
                    className="w-full rounded-xl border border-zinc-800 py-2 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {lang === 'fa' ? 'بازگشت به منوی اصلی' : 'Back'}
                  </button>
                </div>
              )}

              {simScreen !== 'home' && simScreen !== 'plans' && (
                <button
                  onClick={() => setSimScreen('home')}
                  className="w-full rounded-xl bg-[#18181E] border border-zinc-800 py-2 text-xs text-yellow-400 hover:border-yellow-400 cursor-pointer"
                >
                  {lang === 'fa' ? 'بازگشت به منوی اصلی' : 'Back to Menu'}
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-500">
              <span>{lang === 'fa' ? 'اتصال مستقیم به هسته Access' : 'Live DB Connected'}</span>
              <span className="inline-flex items-center gap-1">
                <UserPlus className="h-3 w-3" />
                {botConfig.botCustomersCount} {lang === 'fa' ? 'مشتری ربات' : 'bot users'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
