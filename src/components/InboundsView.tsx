import React, { useState } from 'react';
import { Plus, Power, ServerCog, Trash2, X } from 'lucide-react';
import { t } from '../i18n/translations';
import { InboundConfig, InboundHost, LanguageCode, VpnCoreId } from '../types/vpn';

interface InboundsViewProps {
  lang: LanguageCode;
  inbounds: InboundConfig[];
  onUpdateInbounds: (next: InboundConfig[]) => void;
}

export const InboundsView: React.FC<InboundsViewProps> = ({
  lang,
  inbounds,
  onUpdateInbounds,
}) => {
  const [selectedId, setSelectedId] = useState<string>(inbounds[0]?.id ?? '');
  const [showAddInbound, setShowAddInbound] = useState(false);
  const [showAddHost, setShowAddHost] = useState(false);

  const [newTag, setNewTag] = useState('');
  const [newCore, setNewCore] = useState<VpnCoreId>('xray');
  const [newPort, setNewPort] = useState(2053);
  const [newTransport, setNewTransport] = useState('xhttp');
  const [newSecurity, setNewSecurity] = useState('reality');
  const [newSni, setNewSni] = useState('www.speedtest.net');

  const [hostRemark, setHostRemark] = useState('🇩🇪 {USERNAME} · CDN Fast');
  const [hostAddress, setHostAddress] = useState('104.16.132.229');
  const [hostPort, setHostPort] = useState(443);
  const [hostSni, setHostSni] = useState('cdn.access-limoo.net');
  const [hostPath, setHostPath] = useState('/access-xhttp');

  const activeInbound = inbounds.find((i) => i.id === selectedId) ?? inbounds[0];

  const handleAddInbound = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTag.trim()) return;
    const item: InboundConfig = {
      id: `inb-${Date.now()}`,
      tag: newTag.trim().toUpperCase().replace(/\s+/g, '_'),
      coreId: newCore,
      protocol: newCore === 'xray' ? 'vless' : newCore,
      listen: '0.0.0.0',
      port: newPort,
      transport: newTransport,
      security: newSecurity,
      sni: newSni,
      enabled: true,
      hosts: [],
    };
    onUpdateInbounds([item, ...inbounds]);
    setSelectedId(item.id);
    setShowAddInbound(false);
    setNewTag('');
  };

  const handleAddHost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInbound || !hostAddress.trim()) return;
    const host: InboundHost = {
      id: `hst-${Date.now()}`,
      remark: hostRemark.trim() || '{USERNAME}',
      address: hostAddress.trim(),
      port: hostPort,
      sni: hostSni.trim(),
      hostHeader: hostSni.trim(),
      path: hostPath.trim(),
      security: 'inbound_default',
      alpn: 'h2,http/1.1',
      fingerprint: 'chrome',
      fragment: '10-30,10-20,tlshello',
      enabled: true,
    };
    onUpdateInbounds(
      inbounds.map((inb) =>
        inb.id === activeInbound.id ? { ...inb, hosts: [...inb.hosts, host] } : inb
      )
    );
    setShowAddHost(false);
  };

  const toggleHost = (hostId: string) => {
    if (!activeInbound) return;
    onUpdateInbounds(
      inbounds.map((inb) =>
        inb.id === activeInbound.id
          ? {
              ...inb,
              hosts: inb.hosts.map((h) =>
                h.id === hostId ? { ...h, enabled: !h.enabled } : h
              ),
            }
          : inb
      )
    );
  };

  const deleteHost = (hostId: string) => {
    if (!activeInbound) return;
    onUpdateInbounds(
      inbounds.map((inb) =>
        inb.id === activeInbound.id
          ? { ...inb, hosts: inb.hosts.filter((h) => h.id !== hostId) }
          : inb
      )
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {t(lang, 'nav_inbounds')}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {lang === 'fa'
              ? 'مدیریت کامل اینباندها و هاست‌های خروجی (مشابه ساختار حرفه‌ای مرزبان و پاسارگاد) با پشتیبانی از متغیرهای {USERNAME} و فرگمنت'
              : 'Manage core Inbounds and per-Inbound Host settings (Marzban & PasarGuard style) with SNI, ALPN, Host headers, and Fragment'}
          </p>
        </div>

        <button
          onClick={() => setShowAddInbound(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 text-sm font-medium text-zinc-950 font-semibold hover:bg-yellow-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>{lang === 'fa' ? 'افزودن Inbound جدید' : 'New Inbound'}</span>
        </button>
      </div>

      {showAddInbound && (
        <form
          onSubmit={handleAddInbound}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              {lang === 'fa' ? 'تعریف Inbound جدید' : 'Create Inbound'}
            </h2>
            <button type="button" onClick={() => setShowAddInbound(false)} className="cursor-pointer">
              <X className="h-4 w-4 text-zinc-400" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <input
              required
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="VLESS_XHTTP_2053"
              dir="ltr"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
            />
            <select
              value={newCore}
              onChange={(e) => setNewCore(e.target.value as VpnCoreId)}
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs"
            >
              <option value="xray">Xray-core</option>
              <option value="singbox">Sing-box</option>
              <option value="hysteria2">Hysteria2</option>
              <option value="wireguard">WireGuard</option>
              <option value="amneziawg">AmneziaWG</option>
              <option value="openvpn">OpenVPN</option>
              <option value="tuic">TUIC v5</option>
              <option value="shadowsocks">Shadowsocks 2022</option>
            </select>
            <input
              type="number"
              value={newPort}
              onChange={(e) => setNewPort(Number(e.target.value) || 443)}
              dir="ltr"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
            />
            <input
              value={newTransport}
              onChange={(e) => setNewTransport(e.target.value)}
              placeholder="xhttp / ws / tcp / quic"
              dir="ltr"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
            />
            <input
              value={newSecurity}
              onChange={(e) => setNewSecurity(e.target.value)}
              placeholder="reality / tls"
              dir="ltr"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
            />
            <input
              value={newSni}
              onChange={(e) => setNewSni(e.target.value)}
              placeholder="SNI"
              dir="ltr"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono-tabular"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-yellow-400 px-4 py-2 text-xs font-medium text-zinc-950 font-semibold hover:bg-yellow-300 cursor-pointer"
            >
              {t(lang, 'save')}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Inbounds List */}
        <div className="lg:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
          {inbounds.map((inb) => {
            const active = activeInbound?.id === inb.id;
            return (
              <div
                key={inb.id}
                onClick={() => setSelectedId(inb.id)}
                className={`p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                  active
                    ? 'bg-yellow-400/8 dark:bg-yellow-400/12'
                    : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <ServerCog className="h-4 w-4 text-yellow-600 dark:text-yellow-400 shrink-0" />
                    <span className="text-sm font-semibold font-mono-tabular truncate">
                      {inb.tag}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-zinc-500 font-mono-tabular">
                    {inb.coreId} · :{inb.port} · {inb.transport}/{inb.security} · {inb.hosts.length}{' '}
                    {lang === 'fa' ? 'هاست' : 'hosts'}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateInbounds(
                      inbounds.map((item) =>
                        item.id === inb.id ? { ...item, enabled: !item.enabled } : item
                      )
                    );
                  }}
                  className={`rounded-md p-1.5 cursor-pointer ${
                    inb.enabled
                      ? 'text-yellow-600 dark:text-yellow-400 bg-yellow-400/10'
                      : 'text-zinc-400 bg-zinc-100 dark:bg-zinc-800'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Hosts Editor for Selected Inbound */}
        <div className="lg:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-5">
          {activeInbound && (
            <>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
                <div>
                  <h2 className="text-base font-semibold font-mono-tabular text-zinc-900 dark:text-zinc-100">
                    {activeInbound.tag}
                  </h2>
                  <p className="text-xs text-zinc-500 font-mono-tabular">
                    {activeInbound.listen}:{activeInbound.port} · {activeInbound.protocol} · SNI:{' '}
                    {activeInbound.sni || 'none'}
                  </p>
                </div>
                <button
                  onClick={() => setShowAddHost((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-yellow-400 px-3 py-2 text-xs font-medium text-zinc-950 font-semibold hover:bg-yellow-300 cursor-pointer shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{lang === 'fa' ? 'افزودن Host جدید' : 'Add Host'}</span>
                </button>
              </div>

              {showAddHost && (
                <form
                  onSubmit={handleAddHost}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <input
                      value={hostRemark}
                      onChange={(e) => setHostRemark(e.target.value)}
                      placeholder="Remark e.g. {USERNAME} · Direct"
                      className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      required
                      value={hostAddress}
                      onChange={(e) => setHostAddress(e.target.value)}
                      placeholder="Address / Clean IP"
                      dir="ltr"
                      className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular"
                    />
                    <input
                      type="number"
                      value={hostPort}
                      onChange={(e) => setHostPort(Number(e.target.value) || 443)}
                      placeholder="Port"
                      dir="ltr"
                      className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular"
                    />
                    <input
                      value={hostSni}
                      onChange={(e) => setHostSni(e.target.value)}
                      placeholder="SNI / Host Header"
                      dir="ltr"
                      className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular"
                    />
                    <input
                      value={hostPath}
                      onChange={(e) => setHostPath(e.target.value)}
                      placeholder="WS / XHTTP Path"
                      dir="ltr"
                      className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular"
                    />
                    <button
                      type="submit"
                      className="rounded-md bg-yellow-400 px-3 py-1.5 text-xs font-medium text-zinc-950 font-semibold hover:bg-yellow-300 cursor-pointer"
                    >
                      {t(lang, 'save')}
                    </button>
                  </div>
                </form>
              )}

              {activeInbound.hosts.length === 0 ? (
                <p className="text-xs text-zinc-500 py-8 text-center">
                  {lang === 'fa'
                    ? 'هنوز هاستی برای این اینباند ثبت نشده است.'
                    : 'No hosts configured for this inbound yet.'}
                </p>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {activeInbound.hosts.map((host) => (
                    <div
                      key={host.id}
                      className="py-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {host.remark}
                        </div>
                        <div className="mt-1 text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
                          {host.address}:{host.port}
                          {host.sni ? ` · SNI: ${host.sni}` : ''}
                          {host.path ? ` · Path: ${host.path}` : ''}
                          {host.fragment ? ` · Frag: ${host.fragment}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => toggleHost(host.id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                            host.enabled
                              ? 'bg-yellow-400/15 text-yellow-600 dark:text-yellow-400'
                              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                          }`}
                        >
                          {host.enabled ? t(lang, 'active') : t(lang, 'disabled')}
                        </button>
                        <button
                          onClick={() => deleteHost(host.id)}
                          className="rounded-md p-1.5 text-zinc-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
