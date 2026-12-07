import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Gamepad2,
  HardDriveDownload,
  Instagram,
  QrCode,
  ShieldAlert,
  Sparkles,
  Youtube,
  Zap,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { t } from '../i18n/translations';
import {
  LanguageCode,
  ServerNode,
  ServerPresetId,
  SpecializedProfile,
  SubPageConfig,
  SystemSettings,
  VpnCoreConfig,
  VpnCoreId,
  VpnUser,
} from '../types/vpn';
import {
  buildCustomerShareMessage,
  buildUserSubscriptionUrl,
  downloadTextFile,
  generateCoreLinkForNode,
  generateSubToken,
  generateUuid,
} from '../utils/configGenerators';

interface EasyWizardViewProps {
  lang: LanguageCode;
  initialPreset?: ServerPresetId;
  nodes: ServerNode[];
  cores: VpnCoreConfig[];
  profiles: SpecializedProfile[];
  subConfig: SubPageConfig;
  settings: SystemSettings;
  onCreateUser: (user: VpnUser) => void;
  onPreviewUserSub: (user: VpnUser) => void;
}

const PRESET_ICONS: Record<ServerPresetId, React.ComponentType<{ className?: string }>> = {
  gaming: Gamepad2,
  instagram: Instagram,
  youtube: Youtube,
  ai_trade: Sparkles,
  anti_censor: ShieldAlert,
  download: HardDriveDownload,
};

export const EasyWizardView: React.FC<EasyWizardViewProps> = ({
  lang,
  initialPreset = 'gaming',
  nodes,
  cores,
  profiles,
  subConfig,
  settings,
  onCreateUser,
  onPreviewUserSub,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<ServerPresetId>(initialPreset);
  const [username, setUsername] = useState('');
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>(['node-de-fra', 'node-ae-dxb']);
  const [trafficGb, setTrafficGb] = useState<number>(100);
  const [durationDays, setDurationDays] = useState<number>(30);
  const [maxDevices, setMaxDevices] = useState<number>(2);
  const [onHold, setOnHold] = useState<boolean>(false);
  const [trafficResetStrategy, setTrafficResetStrategy] = useState<'no_reset' | 'day' | 'week' | 'month' | 'year'>('month');
  const [showAdvancedCores, setShowAdvancedCores] = useState<boolean>(false);
  const [customCores, setCustomCores] = useState<VpnCoreId[] | null>(null);
  const [createdUser, setCreatedUser] = useState<VpnUser | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeQrUri, setActiveQrUri] = useState<string | null>(null);

  const currentProfile = useMemo(
    () => profiles.find((p) => p.id === selectedPreset) ?? profiles[0],
    [profiles, selectedPreset]
  );

  const effectiveCores: VpnCoreId[] = useMemo(() => {
    if (customCores && customCores.length > 0) return customCores;
    return currentProfile.recommendedCores;
  }, [customCores, currentProfile]);

  const handleSelectPreset = (id: ServerPresetId) => {
    setSelectedPreset(id);
    setCustomCores(null);
    if (id === 'gaming') {
      setSelectedNodeIds(['node-ae-dxb', 'node-tr-ist', 'node-de-fra']);
    } else if (id === 'youtube' || id === 'instagram') {
      setSelectedNodeIds(['node-nl-ams', 'node-de-fra']);
    } else if (id === 'ai_trade') {
      setSelectedNodeIds(['node-us-ny', 'node-de-fra']);
    } else {
      setSelectedNodeIds(['node-fi-hel', 'node-de-fra']);
    }
  };

  const toggleNode = (id: string) => {
    setSelectedNodeIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id]
    );
  };

  const toggleCore = (id: VpnCoreId) => {
    const base = effectiveCores;
    const next = base.includes(id)
      ? base.length > 1
        ? base.filter((c) => c !== id)
        : base
      : [...base, id];
    setCustomCores(next);
  };

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCreate = () => {
    const cleanName =
      username.trim().replace(/\s+/g, '_') ||
      `${selectedPreset}_${Math.floor(1000 + Math.random() * 9000)}`;
    const expire = new Date();
    expire.setDate(expire.getDate() + durationDays);

    const newUser: VpnUser = {
      id: `usr-${Date.now()}`,
      username: cleanName,
      uuid: generateUuid(),
      emailNote: t(lang, currentProfile.titleKey),
      status: onHold ? 'on_hold' : 'active',
      preset: selectedPreset,
      cores: effectiveCores,
      nodeIds: selectedNodeIds,
      usedTrafficGb: 0,
      dataLimitGb: trafficGb,
      trafficResetStrategy,
      expireAt: expire.toISOString(),
      onHold,
      onHoldDays: durationDays,
      maxDevices,
      onlineDevices: 0,
      subToken: generateSubToken(),
      resellerId: 'res-1',
      createdAt: new Date().toISOString(),
    };

    onCreateUser(newUser);
    setCreatedUser(newUser);
    setActiveQrUri(null);
  };

  const generatedLinks = useMemo(() => {
    if (!createdUser) return [];
    const targetNodes = nodes.filter((n) => createdUser.nodeIds.includes(n.id));
    const targetCores = cores.filter((c) => createdUser.cores.includes(c.id));
    const list = [];
    for (const node of targetNodes) {
      for (const core of targetCores) {
        list.push(generateCoreLinkForNode(createdUser, core, node, createdUser.preset));
      }
    }
    return list;
  }, [createdUser, nodes, cores]);

  if (createdUser) {
    const subUrl = buildUserSubscriptionUrl(createdUser, settings);
    const shareMsg = buildCustomerShareMessage(
      createdUser,
      subUrl,
      subConfig,
      t(lang, currentProfile.titleKey),
      lang
    );
    const qrTarget = activeQrUri || subUrl;
    const wgItem = generatedLinks.find((l) => l.coreId === 'wireguard' || l.coreId === 'amneziawg');
    const ovpnItem = generatedLinks.find((l) => l.coreId === 'openvpn');
    const sbItem = generatedLinks.find((l) => l.coreId === 'singbox');

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              {t(lang, 'wiz_readyTitle')}
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 font-mono-tabular">
              {createdUser.username} · {t(lang, currentProfile.titleKey)} ·{' '}
              {createdUser.dataLimitGb === 0 ? t(lang, 'wiz_unlimited') : `${createdUser.dataLimitGb} GB`} ·{' '}
              {createdUser.onHoldDays} {t(lang, 'days')}
            </p>
          </div>
          <button
            onClick={() => {
              setCreatedUser(null);
              setUsername('');
            }}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(lang, 'wiz_createAnother')}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* QR & Subscription Actions */}
          <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 flex flex-col items-center text-center">
            <div className="rounded-xl bg-white p-4 border border-zinc-200">
              <QRCodeSVG value={qrTarget} size={196} level="M" />
            </div>
            <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular break-all max-w-full">
              {activeQrUri ? activeQrUri.slice(0, 68) + '...' : subUrl}
            </p>

            <div className="mt-5 w-full space-y-2.5">
              <button
                onClick={() => handleCopy('sub', subUrl)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-yellow-400 px-4 py-2.5 text-sm font-medium text-zinc-950 font-semibold hover:bg-yellow-300 transition-colors cursor-pointer"
              >
                {copiedKey === 'sub' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedKey === 'sub' ? t(lang, 'copied') : t(lang, 'wiz_copySub')}</span>
              </button>

              <button
                onClick={() => handleCopy('msg', shareMsg)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 px-4 py-2.5 text-sm font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {copiedKey === 'msg' ? <Check className="h-4 w-4 text-yellow-400" /> : <Copy className="h-4 w-4" />}
                <span>{copiedKey === 'msg' ? t(lang, 'copied') : t(lang, 'wiz_copyMsg')}</span>
              </button>

              <button
                onClick={() => onPreviewUserSub(createdUser)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <ExternalLink className="h-4 w-4" />
                <span>{t(lang, 'wiz_openSubPreview')}</span>
              </button>
            </div>

            {/* Direct File Downloads */}
            {(wgItem?.fileContent || ovpnItem?.fileContent || sbItem?.fileContent) && (
              <div className="mt-5 w-full pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                {wgItem?.fileContent && (
                  <button
                    onClick={() => downloadTextFile(`${createdUser.username}-wg.conf`, wgItem.fileContent!)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{t(lang, 'wiz_downloadWg')}</span>
                  </button>
                )}
                {ovpnItem?.fileContent && (
                  <button
                    onClick={() => downloadTextFile(`${createdUser.username}.ovpn`, ovpnItem.fileContent!)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{t(lang, 'wiz_downloadOvpn')}</span>
                  </button>
                )}
                {sbItem?.fileContent && (
                  <button
                    onClick={() => downloadTextFile(`${createdUser.username}-singbox.json`, sbItem.fileContent!)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{t(lang, 'wiz_downloadSingbox')}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* All Generated Protocol Links */}
          <div className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {lang === 'fa'
                ? `لینک‌های مستقیم و فایل‌های کانفیگ (${generatedLinks.length} سرور)`
                : `Generated Protocol Links (${generatedLinks.length} configs)`}
            </h2>
            <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[480px] overflow-y-auto">
              {generatedLinks.map((item, idx) => {
                const key = `${item.coreId}-${idx}`;
                return (
                  <div key={key} className="py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {item.countryCode} · {item.nodeName} — {item.label}
                      </div>
                      <div className="mt-0.5 text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400 truncate max-w-md">
                        {item.uri}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => setActiveQrUri(item.uri)}
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        title="QR"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>QR</span>
                      </button>
                      <button
                        onClick={() => handleCopy(key, item.uri)}
                        className="inline-flex items-center gap-1 rounded-md bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                      >
                        {copiedKey === key ? <Check className="h-3.5 w-3.5 text-yellow-400" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copiedKey === key ? t(lang, 'copied') : lang === 'fa' ? 'کپی' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          {t(lang, 'wiz_title')}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          {t(lang, 'wiz_subtitle')}
        </p>
      </div>

      {/* Step 1: Pick Purpose */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {t(lang, 'wiz_step1')}
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {profiles.map((profile) => {
            const Icon = PRESET_ICONS[profile.id];
            const isSelected = selectedPreset === profile.id;
            return (
              <button
                key={profile.id}
                onClick={() => handleSelectPreset(profile.id)}
                className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-yellow-400 bg-yellow-400/5 dark:bg-yellow-400/10'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={`h-5 w-5 ${
                        isSelected ? 'text-yellow-600 dark:text-yellow-400' : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    />
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {t(lang, profile.titleKey)}
                    </span>
                  </div>
                  <span className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
                    {profile.pingTargetMs}
                  </span>
                </div>
                <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {t(lang, profile.subtitleKey)}
                </p>
                <p className="mt-2.5 text-xs font-mono-tabular text-yellow-600 dark:text-yellow-400">
                  {profile.recommendedCores.join(' · ')}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2: Location & Plan */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-6">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {t(lang, 'wiz_step2')}
        </h2>

        {/* Nodes / Countries */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {t(lang, 'wiz_country')}
          </label>
          <div className="flex flex-wrap gap-2">
            {nodes.map((node) => {
              const active = selectedNodeIds.includes(node.id);
              return (
                <button
                  key={node.id}
                  onClick={() => toggleNode(node.id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-yellow-400 bg-yellow-400/10 text-yellow-700 dark:text-yellow-300'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span className="font-mono-tabular">{node.countryCode}</span>
                  <span>{node.countryName}</span>
                  <span className="font-mono-tabular text-zinc-400">{node.pingMs}ms</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              {t(lang, 'wiz_username')}
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={lang === 'fa' ? 'مثلاً: amir_gaming' : 'e.g. amir_gaming'}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-yellow-400"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              {t(lang, 'wiz_traffic')}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[30, 80, 150, 0].map((gb) => (
                <button
                  key={gb}
                  onClick={() => setTrafficGb(gb)}
                  className={`rounded-lg px-2.5 py-2 text-xs font-mono-tabular border cursor-pointer ${
                    trafficGb === gb
                      ? 'border-yellow-400 bg-yellow-400/10 text-yellow-600 dark:text-yellow-300'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {gb === 0 ? t(lang, 'wiz_unlimited') : `${gb} GB`}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              {t(lang, 'wiz_days')}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[7, 30, 90, 365].map((d) => (
                <button
                  key={d}
                  onClick={() => setDurationDays(d)}
                  className={`rounded-lg px-2.5 py-2 text-xs font-mono-tabular border cursor-pointer ${
                    durationDays === d
                      ? 'border-yellow-400 bg-yellow-400/10 text-yellow-600 dark:text-yellow-300'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {d} {t(lang, 'days')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              {t(lang, 'wiz_devices')}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 5].map((dev) => (
                <button
                  key={dev}
                  onClick={() => setMaxDevices(dev)}
                  className={`rounded-lg px-3 py-2 text-xs font-mono-tabular border cursor-pointer ${
                    maxDevices === dev
                      ? 'border-yellow-400 bg-yellow-400/10 text-yellow-600 dark:text-yellow-300'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {dev}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* On-Hold, Periodic Reset & Optional Advanced Cores */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2.5 text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={onHold}
                onChange={(e) => setOnHold(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 accent-yellow-400 focus:ring-yellow-400"
              />
              <span>{t(lang, 'wiz_onHold')}</span>
            </label>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-zinc-500">
                {lang === 'fa' ? 'ریست دوره‌ای حجم:' : 'Traffic Reset:'}
              </span>
              <select
                value={trafficResetStrategy}
                onChange={(e) =>
                  setTrafficResetStrategy(
                    e.target.value as 'no_reset' | 'day' | 'week' | 'month' | 'year'
                  )
                }
                className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
              >
                <option value="no_reset">{lang === 'fa' ? 'بدون ریست' : 'No Reset'}</option>
                <option value="day">{lang === 'fa' ? 'روزانه' : 'Daily'}</option>
                <option value="week">{lang === 'fa' ? 'هفتگی' : 'Weekly'}</option>
                <option value="month">{lang === 'fa' ? 'ماهانه' : 'Monthly'}</option>
                <option value="year">{lang === 'fa' ? 'سالانه' : 'Yearly'}</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvancedCores((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            <span>
              {lang === 'fa' ? 'انتخاب دستی هسته‌ها (اختیاری)' : 'Manual Core Selection (Optional)'}
            </span>
            {showAdvancedCores ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>

        {showAdvancedCores && (
          <div className="flex flex-wrap gap-2 pt-2">
            {cores.map((c) => {
              const active = effectiveCores.includes(c.id);
              return (
                <button
                  key={c.id}
                  onClick={() => toggleCore(c.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    active
                      ? 'border-yellow-400 bg-yellow-400/10 text-yellow-600 dark:text-yellow-300'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="pt-2">
          <button
            onClick={handleCreate}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-yellow-400 px-6 py-3 text-sm font-semibold text-zinc-950 font-semibold hover:bg-yellow-300 transition-colors cursor-pointer"
          >
            <Zap className="h-4 w-4" />
            <span>{t(lang, 'wiz_generateBtn')}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
