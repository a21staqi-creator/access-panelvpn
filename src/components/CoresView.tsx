import React, { useMemo, useState } from 'react';
import { Check, Code2, Copy, KeyRound, Power } from 'lucide-react';
import { t } from '../i18n/translations';
import { LanguageCode, ServerNode, VpnCoreConfig, VpnCoreId, VpnUser } from '../types/vpn';
import {
  buildOpenVpnConf,
  buildSingboxJsonConfig,
  buildWireGuardConf,
  buildXrayJsonConfig,
  generateShortId,
  generateX25519Pair,
} from '../utils/configGenerators';

interface CoresViewProps {
  lang: LanguageCode;
  cores: VpnCoreConfig[];
  sampleUser: VpnUser;
  sampleNode: ServerNode;
  onUpdateCore: (updated: VpnCoreConfig) => void;
}

export const CoresView: React.FC<CoresViewProps> = ({
  lang,
  cores,
  sampleUser,
  sampleNode,
  onUpdateCore,
}) => {
  const [selectedId, setSelectedId] = useState<VpnCoreId>('xray');
  const [showRaw, setShowRaw] = useState(false);
  const [copiedRaw, setCopiedRaw] = useState(false);

  const activeCore = useMemo(
    () => cores.find((c) => c.id === selectedId) ?? cores[0],
    [cores, selectedId]
  );

  const rawPreview = useMemo(() => {
    if (activeCore.id === 'xray') return buildXrayJsonConfig(sampleUser, activeCore, sampleNode, 'anti_censor');
    if (activeCore.id === 'singbox') return buildSingboxJsonConfig(sampleUser, activeCore, sampleNode, 'youtube');
    if (activeCore.id === 'wireguard') return buildWireGuardConf(sampleUser, activeCore, sampleNode, false);
    if (activeCore.id === 'amneziawg') return buildWireGuardConf(sampleUser, activeCore, sampleNode, true);
    if (activeCore.id === 'openvpn') return buildOpenVpnConf(sampleUser, activeCore, sampleNode);
    return JSON.stringify(
      {
        core: activeCore.name,
        port: activeCore.defaultPort,
        transport: activeCore.transport,
        security: activeCore.security,
        sni: activeCore.sni,
        upMbps: activeCore.upMbps,
        downMbps: activeCore.downMbps,
        obfsPassword: activeCore.obfsPassword,
      },
      null,
      2
    );
  }, [activeCore, sampleUser, sampleNode]);

  const handleGenerateKeys = () => {
    const pair = generateX25519Pair();
    const sid = generateShortId();
    onUpdateCore({
      ...activeCore,
      publicKey: pair.publicKey,
      privateKey: pair.privateKey,
      shortId: sid,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          {t(lang, 'cores_title')}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl">
          {t(lang, 'cores_subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Core List */}
        <div className="lg:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
          {cores.map((core) => {
            const selected = core.id === activeCore.id;
            return (
              <div
                key={core.id}
                onClick={() => setSelectedId(core.id)}
                className={`p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                  selected
                    ? 'bg-yellow-400/8 dark:bg-yellow-400/12'
                    : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {core.name}
                    </span>
                    <span className="text-xs font-mono-tabular text-zinc-400">
                      :{core.defaultPort}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {core.engineLabel}
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateCore({ ...core, enabled: !core.enabled });
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer shrink-0 ${
                    core.enabled
                      ? 'bg-yellow-400/15 text-yellow-600 dark:text-yellow-400'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <Power className="h-3 w-3" />
                  <span>{core.enabled ? t(lang, 'cores_enabled') : t(lang, 'cores_disabled')}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Core Inspector */}
        <div className="lg:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                {activeCore.name}
              </h2>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                {activeCore.description}
              </p>
              <p className="mt-2 text-xs font-mono-tabular text-zinc-500">
                {activeCore.protocols.join(' · ')}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setShowRaw((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>{t(lang, 'cores_viewRawConfig')}</span>
              </button>
            </div>
          </div>

          {showRaw ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono-tabular text-zinc-500">
                  {activeCore.id.toUpperCase()} Output Preview
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(rawPreview);
                    setCopiedRaw(true);
                    setTimeout(() => setCopiedRaw(false), 1600);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-100 cursor-pointer"
                >
                  {copiedRaw ? <Check className="h-3.5 w-3.5 text-yellow-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedRaw ? t(lang, 'copied') : 'Copy'}</span>
                </button>
              </div>
              <pre className="rounded-lg bg-zinc-950 text-yellow-300 p-4 text-xs font-mono overflow-x-auto max-h-96" dir="ltr">
                {rawPreview}
              </pre>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                    {lang === 'fa' ? 'پورت پیش‌فرض' : 'Default Port'}
                  </label>
                  <input
                    type="number"
                    value={activeCore.defaultPort}
                    onChange={(e) =>
                      onUpdateCore({ ...activeCore, defaultPort: Number(e.target.value) || 443 })
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular text-zinc-900 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                    {lang === 'fa' ? 'پروتکل انتقال (Transport)' : 'Transport'}
                  </label>
                  <select
                    value={activeCore.transport}
                    onChange={(e) => onUpdateCore({ ...activeCore, transport: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="tcp">TCP / Vision</option>
                    <option value="ws">WebSocket (CDN)</option>
                    <option value="grpc">gRPC</option>
                    <option value="xhttp">SplitHTTP / XHTTP</option>
                    <option value="quic">QUIC</option>
                    <option value="udp">UDP Kernel</option>
                    <option value="udp-obfs">UDP Obfuscated</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                    {lang === 'fa' ? 'امنیت / رمزنگاری' : 'Security'}
                  </label>
                  <select
                    value={activeCore.security}
                    onChange={(e) =>
                      onUpdateCore({
                        ...activeCore,
                        security: e.target.value as VpnCoreConfig['security'],
                      })
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="reality">REALITY (Anti-Active Probe)</option>
                    <option value="tls">TLS 1.3</option>
                    <option value="quic">QUIC TLS + Salamander</option>
                    <option value="tls-crypt">TLS-Crypt v2</option>
                    <option value="noise">Noise Protocol / AWG</option>
                    <option value="none">None / AEAD-2022</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                    SNI / Dest Domain
                  </label>
                  <input
                    type="text"
                    value={activeCore.sni}
                    onChange={(e) => onUpdateCore({ ...activeCore, sni: e.target.value })}
                    placeholder="www.samsung.com"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular text-zinc-900 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                    uTLS Fingerprint
                  </label>
                  <select
                    value={activeCore.fingerprint}
                    onChange={(e) =>
                      onUpdateCore({
                        ...activeCore,
                        fingerprint: e.target.value as VpnCoreConfig['fingerprint'],
                      })
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="chrome">Chrome</option>
                    <option value="ios">iOS Safari</option>
                    <option value="firefox">Firefox</option>
                    <option value="android">Android</option>
                    <option value="random">Randomized</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                    {lang === 'fa' ? 'پهنای باند Brutal (Mbps)' : 'Brutal Bandwidth (Up/Down Mbps)'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={activeCore.upMbps}
                      onChange={(e) =>
                        onUpdateCore({ ...activeCore, upMbps: Number(e.target.value) || 100 })
                      }
                      className="w-1/2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-sm font-mono-tabular text-zinc-900 dark:text-zinc-100"
                    />
                    <input
                      type="number"
                      value={activeCore.downMbps}
                      onChange={(e) =>
                        onUpdateCore({ ...activeCore, downMbps: Number(e.target.value) || 500 })
                      }
                      className="w-1/2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-sm font-mono-tabular text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                </div>
              </div>

              {/* Keys & Reality / WireGuard */}
              {(activeCore.publicKey !== undefined || activeCore.security === 'reality') && (
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                      X25519 Keys & ShortID
                    </span>
                    <button
                      onClick={handleGenerateKeys}
                      className="inline-flex items-center gap-1.5 rounded-md bg-yellow-400 px-3 py-1.5 text-xs font-medium text-zinc-950 font-semibold hover:bg-yellow-300 cursor-pointer"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>{t(lang, 'cores_genKeys')}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <span className="block text-[11px] text-zinc-500 mb-1">Public Key</span>
                      <input
                        readOnly
                        value={activeCore.publicKey ?? ''}
                        dir="ltr"
                        className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular text-zinc-700 dark:text-zinc-300"
                      />
                    </div>
                    <div>
                      <span className="block text-[11px] text-zinc-500 mb-1">ShortID</span>
                      <input
                        readOnly
                        value={activeCore.shortId ?? ''}
                        dir="ltr"
                        className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular text-zinc-700 dark:text-zinc-300"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Anti-DPI Fragment & Mux */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-2">
                <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeCore.fragmentEnabled}
                    onChange={(e) =>
                      onUpdateCore({ ...activeCore, fragmentEnabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-zinc-300 accent-yellow-400"
                  />
                  <span>{lang === 'fa' ? 'فعال‌سازی TLS Fragment ضدفیلتر' : 'Enable TLS Fragment'}</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeCore.muxEnabled}
                    onChange={(e) => onUpdateCore({ ...activeCore, muxEnabled: e.target.checked })}
                    className="h-4 w-4 rounded border-zinc-300 accent-yellow-400"
                  />
                  <span>{lang === 'fa' ? 'فعال‌سازی Mux (Multiplex)' : 'Enable Mux'}</span>
                </label>

                {activeCore.fragmentEnabled && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={activeCore.fragmentLength}
                      onChange={(e) =>
                        onUpdateCore({ ...activeCore, fragmentLength: e.target.value })
                      }
                      placeholder="10-30"
                      className="w-1/2 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular"
                    />
                    <input
                      type="text"
                      value={activeCore.fragmentInterval}
                      onChange={(e) =>
                        onUpdateCore({ ...activeCore, fragmentInterval: e.target.value })
                      }
                      placeholder="10-20"
                      className="w-1/2 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular"
                    />
                  </div>
                )}
              </div>

              {/* AmneziaWG specific obfuscation fields */}
              {activeCore.id === 'amneziawg' && activeCore.awgParams && (
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
                  <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                    AmneziaWG Anti-DPI Obfuscation Headers
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {(['jc', 'jmin', 'jmax', 's1', 's2'] as const).map((field) => (
                      <div key={field}>
                        <span className="block text-[11px] uppercase text-zinc-500 mb-1">
                          {field}
                        </span>
                        <input
                          type="number"
                          value={activeCore.awgParams![field]}
                          onChange={(e) =>
                            onUpdateCore({
                              ...activeCore,
                              awgParams: {
                                ...activeCore.awgParams!,
                                [field]: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-xs font-mono-tabular"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* OpenVPN specific fields */}
              {activeCore.id === 'openvpn' && activeCore.ovpnParams && (
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <span className="block text-xs text-zinc-500 mb-1">Protocol</span>
                    <select
                      value={activeCore.ovpnParams.proto}
                      onChange={(e) =>
                        onUpdateCore({
                          ...activeCore,
                          ovpnParams: {
                            ...activeCore.ovpnParams!,
                            proto: e.target.value as 'udp' | 'tcp',
                          },
                        })
                      }
                      className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                    >
                      <option value="udp">UDP (Fastest)</option>
                      <option value="tcp">TCP 443 (Stealth)</option>
                    </select>
                  </div>
                  <div>
                    <span className="block text-xs text-zinc-500 mb-1">Cipher</span>
                    <select
                      value={activeCore.ovpnParams.cipher}
                      onChange={(e) =>
                        onUpdateCore({
                          ...activeCore,
                          ovpnParams: {
                            ...activeCore.ovpnParams!,
                            cipher: e.target.value as 'AES-256-GCM' | 'CHACHA20-POLY1305',
                          },
                        })
                      }
                      className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                    >
                      <option value="AES-256-GCM">AES-256-GCM</option>
                      <option value="CHACHA20-POLY1305">CHACHA20-POLY1305</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 pt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeCore.ovpnParams.dco}
                      onChange={(e) =>
                        onUpdateCore({
                          ...activeCore,
                          ovpnParams: { ...activeCore.ovpnParams!, dco: e.target.checked },
                        })
                      }
                      className="h-4 w-4 rounded border-zinc-300 accent-yellow-400"
                    />
                    <span>Kernel DCO Acceleration</span>
                  </label>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
