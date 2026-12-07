import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  MessageCircle,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatLocalizedDate, t } from '../i18n/translations';
import {
  LanguageCode,
  ServerNode,
  SubPageConfig,
  SystemSettings,
  VpnCoreConfig,
  VpnUser,
} from '../types/vpn';
import {
  buildUserSubscriptionUrl,
  downloadTextFile,
  generateCoreLinkForNode,
} from '../utils/configGenerators';

interface SubPagePreviewCardProps {
  lang: LanguageCode;
  user: VpnUser;
  subConfig: SubPageConfig;
  nodes: ServerNode[];
  cores: VpnCoreConfig[];
  settings: SystemSettings;
  compactMobile?: boolean;
}

export const SubPagePreviewCard: React.FC<SubPagePreviewCardProps> = ({
  lang,
  user,
  subConfig,
  nodes,
  cores,
  settings,
  compactMobile = false,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const subUrl = buildUserSubscriptionUrl(user, settings);

  const links = useMemo(() => {
    const userNodes = nodes.filter((n) => user.nodeIds.includes(n.id));
    const userCores = cores.filter((c) => user.cores.includes(c.id));
    return userNodes.flatMap((node) =>
      userCores.map((core) => generateCoreLinkForNode(user, core, node, user.preset))
    );
  }, [user, nodes, cores]);

  const handleCopy = (key: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const isLightTheme = subConfig.themeStyle === 'daylight';
  const surfaceBg = isLightTheme
    ? 'bg-white text-zinc-950 border-zinc-200'
    : subConfig.themeStyle === 'minimal'
      ? 'bg-zinc-950 text-zinc-100 border-zinc-800'
      : 'bg-[#09090B] text-zinc-100 border-zinc-800';

  const cardInner = isLightTheme
    ? 'bg-zinc-50 border-zinc-200'
    : 'bg-[#111115] border-zinc-800';

  const isBrightAccent = (() => {
    const hex = subConfig.accentColor.replace('#', '');
    if (hex.length !== 6) return false;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 150;
  })();

  const quotaPct =
    user.dataLimitGb === 0
      ? 15
      : Math.min(100, Math.round((user.usedTrafficGb / user.dataLimitGb) * 100));

  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(user.expireAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  return (
    <div
      className={`rounded-2xl border overflow-hidden ${surfaceBg} ${
        compactMobile ? 'max-w-[400px] mx-auto' : 'w-full'
      }`}
    >
      {/* Top Banner */}
      {subConfig.showBanner && (
        <div className="relative h-36 w-full overflow-hidden bg-zinc-950">
          <img
            src={subConfig.bannerImage}
            alt={subConfig.brandTitle}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
          <div className="absolute bottom-4 inset-x-5 flex items-center gap-3">
            <img
              src={subConfig.avatarImage}
              alt={subConfig.resellerName}
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-xl object-cover border border-white/20 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-white truncate">
                {subConfig.brandTitle}
              </h2>
              <p className="text-xs text-zinc-200 truncate">{subConfig.brandSubtitle}</p>
            </div>
          </div>
        </div>
      )}

      <div className="p-5 space-y-5">
        {!subConfig.showBanner && (
          <div className="flex items-center gap-3 pb-3 border-b border-zinc-200/15">
            <img
              src={subConfig.avatarImage}
              alt={subConfig.resellerName}
              referrerPolicy="no-referrer"
              className="h-11 w-11 rounded-xl object-cover shrink-0"
            />
            <div>
              <h2 className="text-base font-semibold">{subConfig.brandTitle}</h2>
              <p className="text-xs opacity-70">{subConfig.brandSubtitle}</p>
            </div>
          </div>
        )}

        {/* Announcement */}
        {subConfig.announcementText && (
          <div className={`rounded-xl border p-3.5 text-xs leading-relaxed ${cardInner}`}>
            {subConfig.announcementText}
          </div>
        )}

        {/* Account Status & Usage */}
        <div className={`rounded-xl border p-4 space-y-3 ${cardInner}`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs opacity-65">
                {lang === 'fa' ? 'اشتراک کاربر' : 'Account'}
              </div>
              <div className="text-sm font-semibold font-mono-tabular">{user.username}</div>
            </div>
            <div className="text-end">
              <span
                className="text-xs font-semibold"
                style={{ color: subConfig.accentColor }}
              >
                {t(lang, user.status)}
              </span>
              <div className="text-xs opacity-65 font-mono-tabular">
                {user.onHold
                  ? `${user.onHoldDays} ${t(lang, 'days')} (${t(lang, 'on_hold')})`
                  : `${daysLeft} ${t(lang, 'days')} · ${formatLocalizedDate(
                      user.expireAt,
                      lang,
                      subConfig.showJalaliDate
                    )}`}
              </div>
            </div>
          </div>

          {subConfig.showUsageBar && (
            <div>
              <div className="flex items-center justify-between text-xs font-mono-tabular mb-1.5">
                <span>
                  {user.usedTrafficGb.toFixed(1)} GB {lang === 'fa' ? 'مصرف‌شده' : 'used'}
                </span>
                <span>
                  {user.dataLimitGb === 0
                    ? t(lang, 'wiz_unlimited')
                    : `${user.dataLimitGb} GB ${lang === 'fa' ? 'کل' : 'total'}`}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-500/20 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${quotaPct}%`, backgroundColor: subConfig.accentColor }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Universal Sub Link + QR */}
        <div className={`rounded-xl border p-4 flex flex-col items-center gap-3 text-center ${cardInner}`}>
          {subConfig.showQrCode && (
            <div className="rounded-xl bg-white p-3 border border-zinc-200">
              <QRCodeSVG value={subUrl} size={136} level="M" />
            </div>
          )}
          <div className="w-full">
            <div className="text-xs opacity-65 mb-1">
              {lang === 'fa' ? 'لینک هوشمند اشتراک (همه سرورها)' : 'Smart Subscription URL'}
            </div>
            <div className="rounded-lg border border-zinc-500/20 px-3 py-2 text-xs font-mono-tabular truncate" dir="ltr">
              {subUrl}
            </div>
          </div>
          <button
            onClick={() => handleCopy('sub-main', subUrl)}
            style={{
              backgroundColor: subConfig.accentColor,
              color: isBrightAccent ? '#09090B' : '#FFFFFF',
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            {copiedKey === 'sub-main' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copiedKey === 'sub-main' ? t(lang, 'copied') : t(lang, 'wiz_copySub')}</span>
          </button>
        </div>

        {/* Client App Auto-Import Buttons */}
        {subConfig.showClientDownloads && (
          <div className="space-y-2.5">
            <div className="text-xs font-semibold opacity-80">
              {lang === 'fa'
                ? 'افزودن با یک کلیک به برنامه‌ها و لینک دانلود'
                : '1-Click Import & Client Apps'}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {subConfig.clientApps
                .filter((a) => a.enabled)
                .map((app) => (
                  <div
                    key={app.id}
                    className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 ${cardInner}`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{app.name}</div>
                      <div className="text-[11px] opacity-60">{app.platform}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={`${app.schemePrefix}${encodeURIComponent(subUrl)}`}
                        className="rounded p-1.5 hover:bg-slate-500/15"
                        title="Import"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href={app.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded p-1.5 hover:bg-slate-500/15"
                        title="Download App"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Individual Server Links */}
        {subConfig.showIndividualLinks && (
          <div className="space-y-2">
            <div className="text-xs font-semibold opacity-80">
              {lang === 'fa'
                ? `سرورها و فایل‌های مستقیم (${links.length})`
                : `Direct Server Configs (${links.length})`}
            </div>
            <div className={`rounded-xl border divide-y divide-slate-500/15 max-h-56 overflow-y-auto ${cardInner}`}>
              {links.map((item, idx) => {
                const nodeObj = nodes.find((n) => n.name === item.nodeName);
                const k = `link-${idx}`;
                return (
                  <div key={k} className="p-3 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium truncate">
                        {item.countryCode} · {item.nodeName} — {item.label}
                      </div>
                      {subConfig.showNodePing && nodeObj && (
                        <div className="text-[11px] opacity-60 font-mono-tabular">
                          {nodeObj.pingMs} ms
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.fileContent && item.fileExt && (
                        <button
                          onClick={() =>
                            downloadTextFile(`${user.username}-${item.coreId}.${item.fileExt}`, item.fileContent!)
                          }
                          className="rounded-md border border-slate-500/25 px-2 py-1 text-[11px] hover:bg-slate-500/15 cursor-pointer"
                        >
                          .{item.fileExt}
                        </button>
                      )}
                      <button
                        onClick={() => handleCopy(k, item.uri)}
                        className="rounded-md border border-slate-500/25 px-2 py-1 text-[11px] hover:bg-slate-500/15 cursor-pointer"
                      >
                        {copiedKey === k ? t(lang, 'copied') : lang === 'fa' ? 'کپی' : 'Copy'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Reseller Info & Support Card */}
        <div className={`rounded-xl border p-4 space-y-3 ${cardInner}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" style={{ color: subConfig.accentColor }} />
              <span className="text-xs font-semibold">{subConfig.resellerName}</span>
            </div>
            <span className="text-[11px] opacity-65">{subConfig.resellerBadgeText}</span>
          </div>
          <p className="text-xs leading-relaxed opacity-80">{subConfig.resellerBio}</p>
          {subConfig.renewalNotice && (
            <p className="text-[11px] opacity-75">{subConfig.renewalNotice}</p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            {subConfig.supportTelegram && (
              <a
                href={`https://t.me/${subConfig.supportTelegram.replace('@', '')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-500/25 px-3 py-1.5 text-xs hover:bg-slate-500/10"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{subConfig.supportTelegram}</span>
              </a>
            )}
            {subConfig.supportWhatsapp && (
              <a
                href={`https://wa.me/${subConfig.supportWhatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-500/25 px-3 py-1.5 text-xs hover:bg-slate-500/10"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
            )}
            {subConfig.websiteUrl && (
              <a
                href={subConfig.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-500/25 px-3 py-1.5 text-xs hover:bg-slate-500/10"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Website</span>
              </a>
            )}
          </div>
        </div>

        {/* Tutorial Steps */}
        {subConfig.tutorialSteps.length > 0 && (
          <div className={`rounded-xl border p-4 space-y-2 ${cardInner}`}>
            <div className="text-xs font-semibold">
              {lang === 'fa' ? 'راهنمای سریع اتصال' : 'Quick Connection Guide'}
            </div>
            <div className="space-y-1.5 text-xs opacity-80">
              {subConfig.tutorialSteps.map((step, i) => (
                <p key={i}>{step}</p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
