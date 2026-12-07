import React, { useState } from 'react';
import { Check, Copy, Plus, Server, Terminal, X } from 'lucide-react';
import { t } from '../i18n/translations';
import { LanguageCode, ServerNode } from '../types/vpn';
import { WorldTopologyMap } from './WorldTopologyMap';

interface NodesViewProps {
  lang: LanguageCode;
  nodes: ServerNode[];
  onUpdateNodes: (next: ServerNode[]) => void;
}

export const NodesView: React.FC<NodesViewProps> = ({ lang, nodes, onUpdateNodes }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newCountryCode, setNewCountryCode] = useState('GB');
  const [newCountryName, setNewCountryName] = useState('انگلیس (لندن)');
  const [newCity, setNewCity] = useState('London');
  const [newIp, setNewIp] = useState('');
  const [newTunnel, setNewTunnel] = useState('IR-Tehran Relay');

  const handleCopyInstall = (node: ServerNode) => {
    const cmd = `bash <(curl -Ls https://get.access-limoo.net/node.sh) --name "${node.id}" --ip "${node.ip}" --cores xray,singbox,wireguard,hysteria2,openvpn`;
    navigator.clipboard.writeText(cmd);
    setCopiedId(node.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleAddNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newIp.trim()) return;
    const node: ServerNode = {
      id: `node-${newCountryCode.toLowerCase()}-${Date.now().toString().slice(-4)}`,
      name: newName.trim(),
      countryCode: newCountryCode.toUpperCase(),
      countryName: newCountryName.trim(),
      city: newCity.trim(),
      ip: newIp.trim(),
      domain: `${newCountryCode.toLowerCase()}-${newCity.toLowerCase().replace(/\s+/g, '')}.access-limoo.net`,
      role: 'exit',
      status: 'online',
      pingMs: 49,
      cpuUsage: 14,
      ramUsage: 22,
      bandwidthUsedTb: 0,
      bandwidthLimitTb: 30,
      activeUsers: 0,
      supportedCores: ['xray', 'singbox', 'wireguard', 'amneziawg', 'hysteria2', 'openvpn'],
      warpEnabled: true,
      bbrEnabled: true,
      tunnelFrom: newTunnel.trim() || undefined,
    };
    onUpdateNodes([node, ...nodes]);
    setShowAdd(false);
    setNewName('');
    setNewIp('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {t(lang, 'nodes_title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl">
            {t(lang, 'nodes_subtitle')}
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 text-sm font-medium text-zinc-950 font-semibold hover:bg-yellow-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>{t(lang, 'nodes_addNode')}</span>
        </button>
      </div>

      <WorldTopologyMap lang={lang} nodes={nodes} />

      {showAdd && (
        <form
          onSubmit={handleAddNode}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {t(lang, 'nodes_addNode')}
            </h2>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="text-zinc-400 hover:text-zinc-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="London Gaming Node"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={newCountryCode}
              onChange={(e) => setNewCountryCode(e.target.value)}
              placeholder="GB"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
            />
            <input
              type="text"
              value={newCountryName}
              onChange={(e) => setNewCountryName(e.target.value)}
              placeholder="کشور و شهر"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={newIp}
              onChange={(e) => setNewIp(e.target.value)}
              placeholder="185.x.x.x"
              dir="ltr"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono-tabular"
            />
            <input
              type="text"
              value={newTunnel}
              onChange={(e) => setNewTunnel(e.target.value)}
              placeholder="Tunnel Relay (optional)"
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 px-4 py-2 text-xs font-medium cursor-pointer"
            >
              {t(lang, 'cancel')}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-yellow-400 px-4 py-2 text-xs font-medium text-zinc-950 font-semibold hover:bg-yellow-300 cursor-pointer"
            >
              {t(lang, 'save')}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {nodes.map((node) => (
          <div
            key={node.id}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                  <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {node.countryCode} · {node.name}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {node.countryName} · {node.ip}
                </p>
              </div>
              <span
                className={`text-xs font-medium ${
                  node.status === 'online'
                    ? 'text-yellow-600 dark:text-yellow-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {node.status === 'online' ? t(lang, 'active') : 'Maintenance'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs font-mono-tabular border-y border-zinc-100 dark:border-zinc-800 py-3">
              <div>
                <span className="block text-zinc-400">Ping</span>
                <span className="text-zinc-900 dark:text-zinc-100 font-medium">{node.pingMs} ms</span>
              </div>
              <div>
                <span className="block text-zinc-400">CPU / RAM</span>
                <span className="text-zinc-900 dark:text-zinc-100 font-medium">
                  {node.cpuUsage}% / {node.ramUsage}%
                </span>
              </div>
              <div>
                <span className="block text-zinc-400">Bandwidth</span>
                <span className="text-zinc-900 dark:text-zinc-100 font-medium">
                  {node.bandwidthUsedTb}/{node.bandwidthLimitTb} TB
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 text-zinc-600 dark:text-zinc-400">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={node.warpEnabled}
                    onChange={(e) =>
                      onUpdateNodes(
                        nodes.map((n) =>
                          n.id === node.id ? { ...n, warpEnabled: e.target.checked } : n
                        )
                      )
                    }
                    className="h-3.5 w-3.5 rounded border-zinc-300 accent-yellow-400"
                  />
                  <span>WARP</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={node.bbrEnabled}
                    onChange={(e) =>
                      onUpdateNodes(
                        nodes.map((n) =>
                          n.id === node.id ? { ...n, bbrEnabled: e.target.checked } : n
                        )
                      )
                    }
                    className="h-3.5 w-3.5 rounded border-zinc-300 accent-yellow-400"
                  />
                  <span>BBR v3</span>
                </label>
                {node.tunnelFrom && (
                  <span className="text-yellow-600 dark:text-yellow-400">{node.tunnelFrom}</span>
                )}
              </div>

              <button
                onClick={() => handleCopyInstall(node)}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                {copiedId === node.id ? (
                  <Check className="h-3.5 w-3.5 text-yellow-400" />
                ) : (
                  <Terminal className="h-3.5 w-3.5" />
                )}
                <span>{copiedId === node.id ? t(lang, 'copied') : t(lang, 'nodes_installScript')}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
