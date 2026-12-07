import React, { useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { t } from '../i18n/translations';
import {
  LanguageCode,
  ServerNode,
  SubPageConfig,
  SystemSettings,
  VpnCoreConfig,
  VpnUser,
} from '../types/vpn';
import { SubPagePreviewCard } from './SubPagePreviewCard';

interface SubStudioViewProps {
  lang: LanguageCode;
  subConfig: SubPageConfig;
  onUpdateSubConfig: (next: SubPageConfig) => void;
  previewUser: VpnUser;
  nodes: ServerNode[];
  cores: VpnCoreConfig[];
  settings: SystemSettings;
}

type StudioTab = 'branding' | 'reseller' | 'apps';

export const SubStudioView: React.FC<SubStudioViewProps> = ({
  lang,
  subConfig,
  onUpdateSubConfig,
  previewUser,
  nodes,
  cores,
  settings,
}) => {
  const [tab, setTab] = useState<StudioTab>('branding');
  const [mobilePreview, setMobilePreview] = useState(true);

  const applyQuickTemplate = (preset: 'vip_dark' | 'clean_light' | 'gamer_minimal') => {
    if (preset === 'vip_dark') {
      onUpdateSubConfig({
        ...subConfig,
        templateName: 'قالب رسمی Access VIP',
        themeStyle: 'obsidian',
        accentColor: '#facc15',
        showBanner: true,
      });
    } else if (preset === 'clean_light') {
      onUpdateSubConfig({
        ...subConfig,
        templateName: 'قالب روشن فروشگاهی',
        themeStyle: 'daylight',
        accentColor: '#0284c7',
        showBanner: true,
      });
    } else {
      onUpdateSubConfig({
        ...subConfig,
        templateName: 'قالب مینیمال گیمینگ',
        themeStyle: 'minimal',
        accentColor: '#f59e0b',
        showBanner: false,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {t(lang, 'sub_title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
            {t(lang, 'sub_subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => applyQuickTemplate('vip_dark')}
            className="rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {lang === 'fa' ? 'قالب VIP تیره' : 'VIP Dark'}
          </button>
          <button
            onClick={() => applyQuickTemplate('clean_light')}
            className="rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {lang === 'fa' ? 'قالب روشن' : 'Daylight'}
          </button>
          <button
            onClick={() => applyQuickTemplate('gamer_minimal')}
            className="rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {lang === 'fa' ? 'مینیمال گیمینگ' : 'Minimal'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Editor Column */}
        <div className="xl:col-span-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-5">
          {/* Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            {(
              [
                ['branding', lang === 'fa' ? 'ظاهر و امکانات صفحه ساب' : 'Theme & Layout'],
                ['reseller', lang === 'fa' ? 'توضیحات نماینده و پشتیبانی' : 'Reseller & Support'],
                ['apps', lang === 'fa' ? 'اپلیکیشن‌ها و راهنما' : 'Apps & Guide'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex-1 py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  tab === id
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'branding' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'عنوان برند صفحه ساب' : 'Brand Title'}
                  </label>
                  <input
                    type="text"
                    value={subConfig.brandTitle}
                    onChange={(e) =>
                      onUpdateSubConfig({ ...subConfig, brandTitle: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'زیرعنوان توضیح کوتاه' : 'Brand Subtitle'}
                  </label>
                  <input
                    type="text"
                    value={subConfig.brandSubtitle}
                    onChange={(e) =>
                      onUpdateSubConfig({ ...subConfig, brandSubtitle: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'استایل تم صفحه' : 'Page Theme'}
                  </label>
                  <select
                    value={subConfig.themeStyle}
                    onChange={(e) =>
                      onUpdateSubConfig({
                        ...subConfig,
                        themeStyle: e.target.value as SubPageConfig['themeStyle'],
                      })
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                  >
                    <option value="obsidian">Obsidian Dark (VIP)</option>
                    <option value="emerald">Limoo Gold Studio</option>
                    <option value="daylight">Daylight Clean (Light)</option>
                    <option value="minimal">Minimalist</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'رنگ اصلی دکمه‌ها' : 'Accent Color'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={subConfig.accentColor}
                      onChange={(e) =>
                        onUpdateSubConfig({ ...subConfig, accentColor: e.target.value })
                      }
                      className="h-9 w-12 rounded border border-zinc-300 dark:border-zinc-700 bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={subConfig.accentColor}
                      onChange={(e) =>
                        onUpdateSubConfig({ ...subConfig, accentColor: e.target.value })
                      }
                      dir="ltr"
                      className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  {lang === 'fa' ? 'اطلاعیه ویژه بالای صفحه ساب' : 'Top Announcement Banner'}
                </label>
                <textarea
                  rows={2}
                  value={subConfig.announcementText}
                  onChange={(e) =>
                    onUpdateSubConfig({ ...subConfig, announcementText: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                {(
                  [
                    ['showBanner', lang === 'fa' ? 'نمایش بنر هدر' : 'Show Header Banner'],
                    ['showQrCode', lang === 'fa' ? 'نمایش QR Code' : 'Show QR Code'],
                    ['showUsageBar', lang === 'fa' ? 'نوار مصرف حجم' : 'Show Usage Bar'],
                    ['showJalaliDate', lang === 'fa' ? 'تاریخ شمسی (ایران)' : 'Jalali Calendar'],
                    ['showNodePing', lang === 'fa' ? 'نمایش پینگ نودها' : 'Show Node Ping'],
                    ['showIndividualLinks', lang === 'fa' ? 'لیست سرورهای تکی' : 'Individual Links'],
                    ['showClientDownloads', lang === 'fa' ? 'دکمه‌های اتصال و اپ' : 'Client Apps'],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={subConfig[field]}
                      onChange={(e) =>
                        onUpdateSubConfig({ ...subConfig, [field]: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-zinc-300 accent-yellow-400"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {tab === 'reseller' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'نام نماینده / فروشنده' : 'Reseller Display Name'}
                  </label>
                  <input
                    type="text"
                    value={subConfig.resellerName}
                    onChange={(e) =>
                      onUpdateSubConfig({ ...subConfig, resellerName: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {lang === 'fa' ? 'عنوان اعتبار / بج نماینده' : 'Verification Label'}
                  </label>
                  <input
                    type="text"
                    value={subConfig.resellerBadgeText}
                    onChange={(e) =>
                      onUpdateSubConfig({ ...subConfig, resellerBadgeText: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  {lang === 'fa' ? 'توضیحات کامل نماینده (نمایش در صفحه ساب)' : 'Reseller Bio & Notes'}
                </label>
                <textarea
                  rows={3}
                  value={subConfig.resellerBio}
                  onChange={(e) =>
                    onUpdateSubConfig({ ...subConfig, resellerBio: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  {lang === 'fa' ? 'پیام شرایط تمدید و تخفیف' : 'Renewal Notice'}
                </label>
                <input
                  type="text"
                  value={subConfig.renewalNotice}
                  onChange={(e) =>
                    onUpdateSubConfig({ ...subConfig, renewalNotice: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Telegram Support ID</label>
                  <input
                    type="text"
                    value={subConfig.supportTelegram}
                    onChange={(e) =>
                      onUpdateSubConfig({ ...subConfig, supportTelegram: e.target.value })
                    }
                    dir="ltr"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={subConfig.supportWhatsapp}
                    onChange={(e) =>
                      onUpdateSubConfig({ ...subConfig, supportWhatsapp: e.target.value })
                    }
                    dir="ltr"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Telegram Channel</label>
                  <input
                    type="text"
                    value={subConfig.telegramChannel}
                    onChange={(e) =>
                      onUpdateSubConfig({ ...subConfig, telegramChannel: e.target.value })
                    }
                    dir="ltr"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Website URL</label>
                  <input
                    type="text"
                    value={subConfig.websiteUrl}
                    onChange={(e) =>
                      onUpdateSubConfig({ ...subConfig, websiteUrl: e.target.value })
                    }
                    dir="ltr"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'apps' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                  {lang === 'fa' ? 'برنامه‌های پیشنهادی اتصال' : 'Enabled Client Applications'}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {subConfig.clientApps.map((app) => (
                    <label
                      key={app.id}
                      className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 text-xs cursor-pointer"
                    >
                      <span>
                        <strong className="font-medium">{app.name}</strong> · {app.platform}
                      </span>
                      <input
                        type="checkbox"
                        checked={app.enabled}
                        onChange={(e) =>
                          onUpdateSubConfig({
                            ...subConfig,
                            clientApps: subConfig.clientApps.map((a) =>
                              a.id === app.id ? { ...a, enabled: e.target.checked } : a
                            ),
                          })
                        }
                        className="h-4 w-4 rounded border-zinc-300 accent-yellow-400"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-200 mb-1.5">
                  {lang === 'fa' ? 'مراحل آموزش به مشتری (هر خط یک مرحله)' : 'Tutorial Steps (One per line)'}
                </label>
                <textarea
                  rows={4}
                  value={subConfig.tutorialSteps.join('\n')}
                  onChange={(e) =>
                    onUpdateSubConfig({
                      ...subConfig,
                      tutorialSteps: e.target.value.split('\n').filter((s) => s.trim().length > 0),
                    })
                  }
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs leading-relaxed"
                />
              </div>
            </div>
          )}
        </div>

        {/* Live Preview Column */}
        <div className="xl:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {t(lang, 'sub_livePreview')}
            </span>
            <div className="flex items-center gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 p-1 border border-zinc-200 dark:border-zinc-800">
              <button
                onClick={() => setMobilePreview(true)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs cursor-pointer ${
                  mobilePreview
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-500'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Mobile</span>
              </button>
              <button
                onClick={() => setMobilePreview(false)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs cursor-pointer ${
                  !mobilePreview
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-500'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>Desktop</span>
              </button>
            </div>
          </div>

          <SubPagePreviewCard
            lang={lang}
            user={previewUser}
            subConfig={subConfig}
            nodes={nodes}
            cores={cores}
            settings={settings}
            compactMobile={mobilePreview}
          />
        </div>
      </div>
    </div>
  );
};
