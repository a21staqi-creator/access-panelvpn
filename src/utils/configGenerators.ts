import {
  ServerNode,
  ServerPresetId,
  SpecializedProfile,
  SubPageConfig,
  SystemSettings,
  VpnCoreConfig,
  VpnCoreId,
  VpnUser,
} from '../types/vpn';

function randomBytesHex(len: number): string {
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function randomBase64Url(byteLen: number): string {
  const arr = new Uint8Array(byteLen);
  crypto.getRandomValues(arr);
  let str = '';
  arr.forEach((b) => {
    str += String.fromCharCode(b);
  });
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  const h = randomBytesHex(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export function generateShortId(): string {
  return randomBytesHex(8);
}

export function generateSubToken(): string {
  return randomBase64Url(12);
}

export function generateX25519Pair(): { publicKey: string; privateKey: string } {
  return {
    publicKey: randomBase64Url(32),
    privateKey: randomBase64Url(32),
  };
}

export interface GeneratedLinkItem {
  coreId: VpnCoreId;
  label: string;
  nodeName: string;
  countryCode: string;
  uri: string;
  fileExt?: string;
  fileContent?: string;
}

export function buildUserSubscriptionUrl(user: VpnUser, settings: SystemSettings): string {
  const domain = settings.subDomain || settings.panelDomain || 'sub.access-limoo.net';
  return `https://${domain}/sub/${user.subToken}`;
}

export function generateCoreLinkForNode(
  user: VpnUser,
  core: VpnCoreConfig,
  node: ServerNode,
  preset: ServerPresetId
): GeneratedLinkItem {
  const host = node.domain || node.ip;
  const tag = encodeURIComponent(`${node.countryCode}-${node.city} [${core.name}] · ${user.username}`);
  const sni = core.sni || 'www.samsung.com';
  const pub = core.publicKey || 'xK8w2P9mN4qR7tV1yZ5bC3dF6hJ0kL2nM4pQ7sT9vX1';
  const sid = core.shortId || 'a1b2c3d4';

  switch (core.id) {
    case 'xray': {
      const flow = core.security === 'reality' ? '&flow=xtls-rprx-vision' : '';
      const frag = core.fragmentEnabled
        ? `&fragment=${encodeURIComponent(`${core.fragmentLength},${core.fragmentInterval},tlshello`)}`
        : '';
      const secParams =
        core.security === 'reality'
          ? `security=reality&pbk=${encodeURIComponent(pub)}&sid=${sid}&sni=${encodeURIComponent(sni)}&fp=${core.fingerprint}${flow}`
          : `security=tls&sni=${encodeURIComponent(sni)}&fp=${core.fingerprint}`;
      const uri = `vless://${user.uuid}@${host}:${core.defaultPort}?encryption=none&type=${core.transport}&${secParams}${frag}#${tag}`;
      return {
        coreId: 'xray',
        label: 'VLESS Reality / XTLS',
        nodeName: node.name,
        countryCode: node.countryCode,
        uri,
        fileExt: 'json',
        fileContent: buildXrayJsonConfig(user, core, node, preset),
      };
    }

    case 'singbox': {
      const uri = `vless://${user.uuid}@${host}:${core.defaultPort}?encryption=none&type=ws&path=%2Fsingbox-${preset}&security=tls&sni=${encodeURIComponent(host)}&fp=${core.fingerprint}#${tag}`;
      return {
        coreId: 'singbox',
        label: 'Sing-box Universal',
        nodeName: node.name,
        countryCode: node.countryCode,
        uri,
        fileExt: 'json',
        fileContent: buildSingboxJsonConfig(user, core, node, preset),
      };
    }

    case 'hysteria2': {
      const obfs = core.obfsPassword
        ? `&obfs=salamander&obfs-password=${encodeURIComponent(core.obfsPassword)}`
        : '';
      const uri = `hy2://${user.uuid}@${host}:${core.defaultPort}/?sni=${encodeURIComponent(sni)}&insecure=0&upmbps=${core.upMbps}&downmbps=${core.downMbps}${obfs}#${tag}`;
      return {
        coreId: 'hysteria2',
        label: 'Hysteria 2 (QUIC)',
        nodeName: node.name,
        countryCode: node.countryCode,
        uri,
      };
    }

    case 'tuic': {
      const uri = `tuic://${user.uuid}:${user.subToken}@${host}:${core.defaultPort}?congestion_control=bbr&alpn=h3&sni=${encodeURIComponent(sni)}&udp_relay_mode=native#${tag}`;
      return {
        coreId: 'tuic',
        label: 'TUIC v5 (0-RTT)',
        nodeName: node.name,
        countryCode: node.countryCode,
        uri,
      };
    }

    case 'wireguard': {
      const conf = buildWireGuardConf(user, core, node, false);
      const uri = `wg://${host}:${core.defaultPort}?publickey=${encodeURIComponent(pub)}&address=10.66.66.2/32&mtu=${preset === 'gaming' ? 1280 : 1420}#${tag}`;
      return {
        coreId: 'wireguard',
        label: 'WireGuard',
        nodeName: node.name,
        countryCode: node.countryCode,
        uri,
        fileExt: 'conf',
        fileContent: conf,
      };
    }

    case 'amneziawg': {
      const conf = buildWireGuardConf(user, core, node, true);
      const awg = core.awgParams ?? { jc: 5, jmin: 50, jmax: 1000, s1: 35, s2: 45, h1: 112233, h2: 445566, h3: 778899, h4: 991122 };
      const uri = `awg://${host}:${core.defaultPort}?publickey=${encodeURIComponent(pub)}&jc=${awg.jc}&jmin=${awg.jmin}&jmax=${awg.jmax}&s1=${awg.s1}&s2=${awg.s2}#${tag}`;
      return {
        coreId: 'amneziawg',
        label: 'AmneziaWG (Anti-DPI)',
        nodeName: node.name,
        countryCode: node.countryCode,
        uri,
        fileExt: 'conf',
        fileContent: conf,
      };
    }

    case 'openvpn': {
      const ovpn = buildOpenVpnConf(user, core, node);
      const proto = core.ovpnParams?.proto ?? 'udp';
      const uri = `openvpn://${host}:${core.defaultPort}?proto=${proto}&cipher=${core.ovpnParams?.cipher ?? 'AES-256-GCM'}#${tag}`;
      return {
        coreId: 'openvpn',
        label: 'OpenVPN (TLS-Crypt)',
        nodeName: node.name,
        countryCode: node.countryCode,
        uri,
        fileExt: 'ovpn',
        fileContent: ovpn,
      };
    }

    case 'shadowsocks': {
      const cred = btoa(`2022-blake3-aes-128-gcm:${user.uuid.slice(0, 16)}`);
      const uri = `ss://${cred}@${host}:${core.defaultPort}#${tag}`;
      return {
        coreId: 'shadowsocks',
        label: 'Shadowsocks 2022 / Outline',
        nodeName: node.name,
        countryCode: node.countryCode,
        uri,
      };
    }

    case 'naiveproxy': {
      const uri = `naive+https://${user.username}:${user.subToken}@${host}:${core.defaultPort}?padding=true#${tag}`;
      return {
        coreId: 'naiveproxy',
        label: 'NaiveProxy (Chrome Stack)',
        nodeName: node.name,
        countryCode: node.countryCode,
        uri,
      };
    }

    case 'tor': {
      const uri = `snowflake://stun.l.google.com:19302?ice=${encodeURIComponent(host)}&fp=${user.uuid.replace(/-/g, '').toUpperCase()}#${tag}`;
      return {
        coreId: 'tor',
        label: 'Tor Snowflake Bridge',
        nodeName: node.name,
        countryCode: node.countryCode,
        uri,
      };
    }
  }
}

export function buildWireGuardConf(
  user: VpnUser,
  core: VpnCoreConfig,
  node: ServerNode,
  amnezia: boolean
): string {
  const priv = core.privateKey || 'uG7nQ9xR4vL2pM8kJ5tW1zY3cB6dF0hN9sQ2mK4xV1E=';
  const pub = core.publicKey || 'xK8w2P9mN4qR7tV1yZ5bC3dF6hJ0kL2nM4pQ7sT9vX1A=';
  const host = node.domain || node.ip;
  const mtu = user.preset === 'gaming' ? 1280 : 1420;
  const awg = core.awgParams ?? { jc: 5, jmin: 50, jmax: 1000, s1: 35, s2: 45, h1: 112233, h2: 445566, h3: 778899, h4: 991122 };
  const awgLines = amnezia
    ? `Jc = ${awg.jc}\nJmin = ${awg.jmin}\nJmax = ${awg.jmax}\nS1 = ${awg.s1}\nS2 = ${awg.s2}\nH1 = ${awg.h1}\nH2 = ${awg.h2}\nH3 = ${awg.h3}\nH4 = ${awg.h4}\n`
    : '';

  return `[Interface]
# User: ${user.username} | Profile: ${user.preset}
PrivateKey = ${priv}
Address = 10.66.66.2/32, fd42:42:42::2/64
DNS = ${user.preset === 'youtube' ? '94.140.14.14, 1.1.1.1' : '1.1.1.1, 8.8.8.8'}
MTU = ${mtu}
${awgLines}
[Peer]
PublicKey = ${pub}
AllowedIPs = 0.0.0.0/0, ::/0
Endpoint = ${host}:${core.defaultPort}
PersistentKeepalive = ${user.preset === 'gaming' ? 15 : 25}
`;
}

export function buildOpenVpnConf(user: VpnUser, core: VpnCoreConfig, node: ServerNode): string {
  const proto = core.ovpnParams?.proto ?? 'udp';
  const cipher = core.ovpnParams?.cipher ?? 'AES-256-GCM';
  const mtu = core.ovpnParams?.mtu ?? (user.preset === 'gaming' ? 1360 : 1500);
  const host = node.domain || node.ip;

  return `# PasargadX OpenVPN Client Profile
# User: ${user.username} | Node: ${node.name} (${node.countryCode})
client
dev tun
proto ${proto}
remote ${host} ${core.defaultPort}
resolv-retry infinite
nobind
persist-key
persist-tun
remote-cert-tls server
cipher ${cipher}
auth SHA256
tun-mtu ${mtu}
verb 3
setenv opt block-outside-dns
<ca>
-----BEGIN CERTIFICATE-----
MIIFazCCA1OgAwIBAgIU${user.subToken.slice(0, 12)}PASARGADCA==
-----END CERTIFICATE-----
</ca>
<tls-crypt>
-----BEGIN OpenVPN Static key V1-----
${user.uuid.replace(/-/g, '')}${user.uuid.replace(/-/g, '')}
-----END OpenVPN Static key V1-----
</tls-crypt>
`;
}

export function buildSingboxJsonConfig(
  user: VpnUser,
  core: VpnCoreConfig,
  node: ServerNode,
  preset: ServerPresetId
): string {
  const host = node.domain || node.ip;
  const config = {
    log: { level: 'info', timestamp: true },
    dns: {
      servers: [
        { tag: 'remote', address: preset === 'youtube' ? 'https://dns.adguard-dns.com/dns-query' : 'https://1.1.1.1/dns-query', detour: 'proxy' },
        { tag: 'local', address: '223.5.5.5', detour: 'direct' },
      ],
      rules: [{ geosite: ['category-ads-all'], server: 'block', disable_cache: true }],
    },
    inbounds: [
      { type: 'tun', tag: 'tun-in', inet4_address: '172.19.0.1/30', mtu: preset === 'gaming' ? 1280 : 9000, auto_route: true, strict_route: true, stack: 'system' },
    ],
    outbounds: [
      {
        type: 'vless',
        tag: 'proxy',
        server: host,
        server_port: core.defaultPort,
        uuid: user.uuid,
        tls: {
          enabled: true,
          server_name: core.sni || host,
          utls: { enabled: true, fingerprint: core.fingerprint },
        },
        transport: { type: 'ws', path: `/singbox-${preset}` },
      },
      { type: 'direct', tag: 'direct' },
      { type: 'block', tag: 'block' },
    ],
    route: {
      rules: [
        { protocol: 'dns', outbound: 'dns-out' },
        ...(preset === 'youtube' ? [{ geosite: ['category-ads-all'], outbound: 'block' }] : []),
        { geoip: ['private', 'ir', 'cn', 'ru'], outbound: 'direct' },
      ],
      final: 'proxy',
      auto_detect_interface: true,
    },
  };
  return JSON.stringify(config, null, 2);
}

export function buildXrayJsonConfig(
  user: VpnUser,
  core: VpnCoreConfig,
  node: ServerNode,
  preset: ServerPresetId
): string {
  const host = node.domain || node.ip;
  const config = {
    remarks: `${node.countryCode}-${preset}-${user.username}`,
    inbounds: [{ port: 10808, listen: '127.0.0.1', protocol: 'socks', settings: { udp: true } }],
    outbounds: [
      {
        protocol: 'vless',
        tag: 'proxy',
        settings: {
          vnext: [
            {
              address: host,
              port: core.defaultPort,
              users: [{ id: user.uuid, encryption: 'none', flow: core.security === 'reality' ? 'xtls-rprx-vision' : '' }],
            },
          ],
        },
        streamSettings: {
          network: core.transport,
          security: core.security,
          realitySettings:
            core.security === 'reality'
              ? { serverName: core.sni, fingerprint: core.fingerprint, publicKey: core.publicKey, shortId: core.shortId }
              : undefined,
          sockopt: core.fragmentEnabled ? { dialerProxy: 'fragment' } : undefined,
        },
      },
      ...(core.fragmentEnabled
        ? [
            {
              protocol: 'freedom',
              tag: 'fragment',
              settings: { fragment: { packets: 'tlshello', length: core.fragmentLength, interval: core.fragmentInterval } },
            },
          ]
        : []),
      { protocol: 'freedom', tag: 'direct' },
      { protocol: 'blackhole', tag: 'block' },
    ],
    routing: {
      domainStrategy: 'IPIfNonMatch',
      rules: [
        { type: 'field', domain: ['geosite:category-ads-all'], outboundTag: 'block' },
        { type: 'field', ip: ['geoip:private', 'geoip:ir'], outboundTag: 'direct' },
      ],
    },
  };
  return JSON.stringify(config, null, 2);
}

export function buildCustomerShareMessage(
  user: VpnUser,
  subUrl: string,
  subConfig: SubPageConfig,
  presetTitle: string,
  lang: 'fa' | 'en' | string
): string {
  const quota = user.dataLimitGb === 0 ? (lang === 'fa' ? 'نامحدود' : 'Unlimited') : `${user.dataLimitGb} GB`;
  if (lang === 'fa') {
    return [
      `اشتراک اختصاصی ${subConfig.brandTitle}`,
      `کاربر: ${user.username}`,
      `سرویس: ${presetTitle}`,
      `حجم بسته: ${quota} | دستگاه مجاز: ${user.maxDevices}`,
      ``,
      `لینک اشتراک هوشمند (در برنامه v2rayNG / Hiddify / Streisand اضافه کنید):`,
      subUrl,
      ``,
      `پشتیبانی: ${subConfig.supportTelegram}`,
    ].join('\n');
  }
  return [
    `${subConfig.brandTitle} VPN Subscription`,
    `User: ${user.username}`,
    `Profile: ${presetTitle}`,
    `Quota: ${quota} | Max Devices: ${user.maxDevices}`,
    ``,
    `Smart Subscription Link (import in v2rayNG / Hiddify / Streisand):`,
    subUrl,
    ``,
    `Support: ${subConfig.supportTelegram}`,
  ].join('\n');
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildSpecializedSummary(profile: SpecializedProfile): string {
  return `${profile.recommendedCores.join(' + ')} · DNS ${profile.dnsPrimary} · MTU ${profile.mtu}`;
}
