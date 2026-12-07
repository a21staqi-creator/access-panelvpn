import React, { useState } from 'react';
import { LanguageCode, ServerNode } from '../types/vpn';

interface WorldTopologyMapProps {
  lang: LanguageCode;
  nodes: ServerNode[];
  onSelectNode?: (node: ServerNode) => void;
}

const COUNTRY_COORDS: Record<string, { x: number; y: number }> = {
  US: { x: 215, y: 128 },
  CA: { x: 195, y: 95 },
  BR: { x: 295, y: 245 },
  GB: { x: 452, y: 98 },
  FR: { x: 465, y: 112 },
  DE: { x: 488, y: 105 },
  NL: { x: 472, y: 96 },
  FI: { x: 525, y: 74 },
  CH: { x: 482, y: 118 },
  TR: { x: 538, y: 132 },
  AE: { x: 586, y: 162 },
  IR: { x: 582, y: 142 },
  IN: { x: 642, y: 175 },
  SG: { x: 705, y: 218 },
  JP: { x: 785, y: 132 },
  KR: { x: 758, y: 130 },
  AU: { x: 782, y: 278 },
};

export const WorldTopologyMap: React.FC<WorldTopologyMapProps> = ({
  lang,
  nodes,
  onSelectNode,
}) => {
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? '');
  const activeNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const relayOrigin = COUNTRY_COORDS.IR;

  const getCoords = (code: string, idx: number) => {
    return (
      COUNTRY_COORDS[code.toUpperCase()] ?? {
        x: 420 + ((idx * 47) % 240),
        y: 110 + ((idx * 31) % 100),
      }
    );
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {lang === 'fa'
              ? 'توپولوژی زنده سرورهای جهانی و تانل‌ها'
              : 'Global Infrastructure Topology & Relay Mesh'}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {lang === 'fa'
              ? 'برای مشاهده وضعیت لحظه‌ای هر کشور روی نود کلیک کنید'
              : 'Select any node marker to inspect latency, load, and active sessions'}
          </p>
        </div>

        {activeNode && (
          <div className="flex items-center gap-3 text-xs font-mono-tabular text-zinc-600 dark:text-zinc-300">
            <span className="font-semibold text-yellow-600 dark:text-yellow-400">
              {activeNode.countryCode} · {activeNode.city}
            </span>
            <span>{activeNode.pingMs} ms</span>
            <span>
              {activeNode.activeUsers} {lang === 'fa' ? 'کاربر' : 'users'}
            </span>
          </div>
        )}
      </div>

      <div className="relative w-full overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-[#09090B]">
        <svg viewBox="0 0 920 340" className="w-full h-auto block">
          <defs>
            <pattern id="mapGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="currentColor"
                className="text-zinc-200/70 dark:text-zinc-800/60"
                strokeWidth="0.6"
              />
            </pattern>
            <linearGradient id="relayArc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#facc15" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#bef264" stopOpacity="0.7" />
            </linearGradient>
          </defs>

          <rect width="920" height="340" fill="url(#mapGrid)" />

          {/* Stylized Continent Silhouettes */}
          <g className="fill-zinc-200/80 dark:fill-zinc-800/70 stroke-zinc-300/60 dark:stroke-zinc-700/60" strokeWidth="1">
            {/* North America */}
            <path d="M 105 70 L 245 60 L 270 115 L 220 165 L 185 180 L 145 145 L 110 110 Z" />
            {/* South America */}
            <path d="M 245 190 L 315 205 L 325 255 L 285 310 L 255 280 L 240 225 Z" />
            {/* Europe */}
            <path d="M 435 62 L 545 55 L 555 110 L 515 130 L 455 132 L 438 102 Z" />
            {/* Africa */}
            <path d="M 445 148 L 535 152 L 560 205 L 520 278 L 478 265 L 450 200 Z" />
            {/* Middle East & Asia */}
            <path d="M 550 80 L 745 68 L 800 115 L 770 175 L 710 220 L 645 195 L 565 170 L 552 130 Z" />
            {/* Australia */}
            <path d="M 735 245 L 818 242 L 828 295 L 760 305 L 732 278 Z" />
          </g>

          {/* Relay Tunnel Arcs */}
          {nodes.map((node, idx) => {
            const pt = getCoords(node.countryCode, idx);
            const midX = (relayOrigin.x + pt.x) / 2;
            const midY = Math.min(relayOrigin.y, pt.y) - 28;
            return (
              <path
                key={`arc-${node.id}`}
                d={`M ${relayOrigin.x} ${relayOrigin.y} Q ${midX} ${midY} ${pt.x} ${pt.y}`}
                fill="none"
                stroke="url(#relayArc)"
                strokeWidth={activeNode?.id === node.id ? 2 : 1.1}
                strokeDasharray="4 4"
                opacity={node.status === 'online' ? 0.85 : 0.25}
              />
            );
          })}

          {/* Relay Hub */}
          <g transform={`translate(${relayOrigin.x}, ${relayOrigin.y})`}>
            <circle r="5" fill="#bef264" />
            <text
              y="-10"
              textAnchor="middle"
              className="fill-lime-600 dark:fill-lime-300 text-[10px] font-mono font-semibold"
            >
              RELAY
            </text>
          </g>

          {/* Node Markers */}
          {nodes.map((node, idx) => {
            const pt = getCoords(node.countryCode, idx);
            const isSelected = activeNode?.id === node.id;
            const fill =
              node.status === 'online'
                ? '#facc15'
                : node.status === 'maintenance'
                  ? '#f59e0b'
                  : '#ef4444';

            return (
              <g
                key={node.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={() => {
                  setSelectedId(node.id);
                  onSelectNode?.(node);
                }}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle r="13" fill="none" stroke={fill} strokeWidth="1.5" opacity="0.7" />
                )}
                <circle r={isSelected ? 6.5 : 5} fill={fill} />
                <text
                  y="16"
                  textAnchor="middle"
                  className="fill-zinc-700 dark:fill-zinc-200 text-[10px] font-mono font-semibold"
                >
                  {node.countryCode} · {node.pingMs}ms
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
