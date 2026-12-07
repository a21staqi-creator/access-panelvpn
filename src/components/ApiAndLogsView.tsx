import React, { useState } from 'react';
import { Check, Copy, KeyRound, Webhook } from 'lucide-react';
import { t } from '../i18n/translations';
import { LanguageCode, SystemSettings } from '../types/vpn';
import { generateSubToken } from '../utils/configGenerators';

interface ApiAndLogsViewProps {
  lang: LanguageCode;
  settings: SystemSettings;
}

const API_ENDPOINTS = [
  { method: 'POST', path: '/api/admin/token', descFa: 'دریافت توکن احراز هویت JWT', descEn: 'Obtain admin OAuth2 Bearer token' },
  { method: 'GET', path: '/api/users', descFa: 'لیست همه کاربران و وضعیت مصرف', descEn: 'List all users with quota & expiry' },
  { method: 'POST', path: '/api/user', descFa: 'ساخت کاربر جدید با هسته‌ها و نودهای دلخواه', descEn: 'Create new user with cores & preset' },
  { method: 'PUT', path: '/api/user/{username}/reset', descFa: 'ریست حجم مصرفی کاربر', descEn: 'Reset user consumed traffic' },
  { method: 'GET', path: '/api/inbounds', descFa: 'دریافت لیست اینباندها و هاست‌ها', descEn: 'Fetch all active inbounds and hosts' },
  { method: 'GET', path: '/sub/{token}', descFa: 'خروجی هوشمند اشتراک (HTML / Base64 / Clash / Sing-box)', descEn: 'Smart multi-format subscription endpoint' },
];

export const ApiAndLogsView: React.FC<ApiAndLogsViewProps> = ({ lang, settings }) => {
  const [apiKey, setApiKey] = useState('acc_live_9f2a8c1d4e7b6a30c5e8');
  const [webhookUrl, setWebhookUrl] = useState(`https://${settings.panelDomain}/hooks/events`);
  const [copied, setCopied] = useState(false);

  const curlSample = `curl -X POST "https://${settings.panelDomain}:${settings.panelPort}/api/user" \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"username":"player_01","preset":"gaming","data_limit_gb":100,"days":30}'`;

  const handleCopy = (val: string) => {
    navigator.clipboard.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          {t(lang, 'nav_api')}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {lang === 'fa'
            ? 'اتصال وب‌سایت فروشگاهی، پنل نمایندگان و ربات‌های خارجی به هسته Access از طریق REST API و Webhook'
            : 'Integrate storefronts, billing automation, and external bots with Access REST API and Webhooks'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Bearer API Key</span>
            <button
              onClick={() => setApiKey(`acc_live_${generateSubToken()}`)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-medium text-zinc-950 font-semibold hover:bg-yellow-300 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>{lang === 'fa' ? 'تولید کلید جدید' : 'Rotate Key'}</span>
            </button>
          </div>
          <input
            readOnly
            value={apiKey}
            dir="ltr"
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
          />

          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>cURL Example</span>
              <button
                onClick={() => handleCopy(curlSample)}
                className="inline-flex items-center gap-1 text-yellow-600 dark:text-yellow-400 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? t(lang, 'copied') : 'Copy'}</span>
              </button>
            </div>
            <pre className="rounded-lg bg-zinc-950 text-yellow-300 p-4 text-xs font-mono overflow-x-auto" dir="ltr">
              {curlSample}
            </pre>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Webhook className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
            <h2 className="text-sm font-semibold">
              {lang === 'fa' ? 'وب‌هوک رویدادهای آنی' : 'Real-Time Event Webhooks'}
            </h2>
          </div>

          <div>
            <label className="block text-xs text-zinc-500 mb-1">Webhook Endpoint URL</label>
            <input
              type="text"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              dir="ltr"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
            {['user.created', 'user.expired', 'user.limited', 'node.offline'].map((ev) => (
              <label key={ev} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="h-4 w-4 rounded accent-yellow-400" />
                <span className="font-mono-tabular">{ev}</span>
              </label>
            ))}
          </div>

          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
            {API_ENDPOINTS.map((ep) => (
              <div key={ep.path} className="py-2 flex items-center justify-between gap-3 text-xs">
                <span className="font-mono-tabular font-semibold text-yellow-600 dark:text-yellow-400" dir="ltr">
                  {ep.method} {ep.path}
                </span>
                <span className="text-zinc-500 truncate">
                  {lang === 'fa' ? ep.descFa : ep.descEn}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
