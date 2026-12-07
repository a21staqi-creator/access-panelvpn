import React, { useRef } from 'react';
import { Download, Globe2, Shield, Upload } from 'lucide-react';
import { SUPPORTED_LANGUAGES, t } from '../i18n/translations';
import { LanguageCode, SystemSettings } from '../types/vpn';

interface SettingsViewProps {
  lang: LanguageCode;
  onChangeLang: (code: LanguageCode) => void;
  settings: SystemSettings;
  onUpdateSettings: (next: SystemSettings) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  lang,
  onChangeLang,
  settings,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackup(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          {t(lang, 'set_title')}
        </h1>
      </div>

      {/* Global Language Matrix */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {t(lang, 'set_languageTitle')}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {SUPPORTED_LANGUAGES.map((item) => {
            const active = lang === item.code;
            return (
              <button
                key={item.code}
                onClick={() => onChangeLang(item.code)}
                className={`rounded-lg border p-3 text-start transition-colors cursor-pointer ${
                  active
                    ? 'border-yellow-400 bg-yellow-400/10 text-yellow-700 dark:text-yellow-300'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono-tabular text-zinc-400">
                  <span>{item.flag}</span>
                  <span>{item.dir.toUpperCase()}</span>
                </div>
                <div className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {item.nativeName}
                </div>
                <div className="text-[11px] text-zinc-500 truncate">{item.regionHint}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Panel Domain, Security & WARP */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {lang === 'fa' ? 'دامنه، امنیت پنل و Cloudflare WARP' : 'Domains, Security & WARP'}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs text-zinc-500 mb-1">Panel Domain</label>
            <input
              type="text"
              value={settings.panelDomain}
              onChange={(e) => onUpdateSettings({ ...settings, panelDomain: e.target.value })}
              dir="ltr"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1">Subscription Domain</label>
            <input
              type="text"
              value={settings.subDomain}
              onChange={(e) => onUpdateSettings({ ...settings, subDomain: e.target.value })}
              dir="ltr"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1">Panel Port & Login Path</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={settings.panelPort}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, panelPort: Number(e.target.value) || 2096 })
                }
                dir="ltr"
                className="w-24 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
              />
              <input
                type="text"
                value={settings.customLoginPath}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, customLoginPath: e.target.value })
                }
                dir="ltr"
                className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-500 mb-1">Cloudflare WARP+ License</label>
            <input
              type="text"
              value={settings.warpLicenseKey}
              onChange={(e) => onUpdateSettings({ ...settings, warpLicenseKey: e.target.value })}
              dir="ltr"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-500 mb-1">
              {lang === 'fa' ? 'بایپس مستقیم سایت‌های داخلی کشور' : 'Direct Local Bypass Country'}
            </label>
            <select
              value={settings.defaultTargetCountry}
              onChange={(e) =>
                onUpdateSettings({ ...settings, defaultTargetCountry: e.target.value })
              }
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
            >
              <option value="IR">Iran (IR Banking & Domestic Direct)</option>
              <option value="RU">Russia (RU Domestic Direct)</option>
              <option value="CN">China (CN Mainland Direct)</option>
              <option value="AE">UAE (AE Local Direct)</option>
              <option value="TR">Turkey (TR Local Direct)</option>
              <option value="GLOBAL">Global (Full Tunnel)</option>
            </select>
          </div>

          <div className="flex flex-col justify-end gap-2">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={settings.twoFactorEnabled}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, twoFactorEnabled: e.target.checked })
                }
                className="h-4 w-4 rounded accent-yellow-400"
              />
              <span>{lang === 'fa' ? 'ورود دو مرحله‌ای (2FA)' : 'Two-Factor Auth (2FA)'}</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={settings.blockAdsAndMalware}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, blockAdsAndMalware: e.target.checked })
                }
                className="h-4 w-4 rounded accent-yellow-400"
              />
              <span>{lang === 'fa' ? 'مسدودسازی سراسری تبلیغات و بدافزار' : 'Global Ad & Malware Block'}</span>
            </label>
          </div>
        </div>
      </section>

      {/* Real VPS Deployment Installer */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {lang === 'fa' ? 'نصب واقعی روی سرور مجازی (Ubuntu / Debian VPS)' : 'Deploy on Real VPS (Ubuntu / Debian)'}
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {lang === 'fa'
                ? 'نصب خودکار Node.js، هسته‌های Xray، Sing-box، WireGuard، OpenVPN، Hysteria2، BBR و سرویس systemd'
                : 'Installs Node.js, Xray, Sing-box, WireGuard, OpenVPN, Hysteria2, BBR, and systemd service'}
            </p>
          </div>
          <a
            href={`/api/vps/install-script?domain=${encodeURIComponent(settings.panelDomain)}&port=${settings.panelPort}`}
            download="install-access.sh"
            className="inline-flex items-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-yellow-300 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            <span>{lang === 'fa' ? 'دانلود اسکریپت نصب (install-access.sh)' : 'Download install-access.sh'}</span>
          </a>
        </div>
        <pre className="rounded-xl bg-zinc-950 border border-zinc-800 text-yellow-300 p-4 text-xs font-mono overflow-x-auto" dir="ltr">
{`bash <(curl -fsSL https://${settings.panelDomain}:${settings.panelPort}/api/vps/install-script)`}
        </pre>
      </section>

      {/* Backup & Restore */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {lang === 'fa' ? 'پشتیبان‌گیری و بازیابی کل اطلاعات پنل' : 'Full System Backup & Restore'}
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {lang === 'fa'
              ? 'خروجی کامل از کاربران، نودها، هسته‌ها و قالب صفحه ساب در قالب فایل JSON'
              : 'Export or restore all users, nodes, core settings, and subscription templates'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={onExportBackup}
            className="inline-flex items-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 text-xs font-medium text-zinc-950 font-semibold hover:bg-yellow-300 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>{t(lang, 'set_exportBackup')}</span>
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFile}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>{t(lang, 'set_importBackup')}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
