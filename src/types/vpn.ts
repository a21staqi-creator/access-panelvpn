export type LanguageCode =
  | 'fa'
  | 'en'
  | 'ar'
  | 'ru'
  | 'zh'
  | 'tr'
  | 'de'
  | 'fr'
  | 'es'
  | 'pt'
  | 'ja'
  | 'ko'
  | 'hi'
  | 'uk'
  | 'vi'
  | 'id';

export type NavSection =
  | 'dashboard'
  | 'wizard'
  | 'users'
  | 'inbounds'
  | 'cores'
  | 'specialized'
  | 'nodes'
  | 'substudio'
  | 'bot'
  | 'resellers'
  | 'api'
  | 'settings';

export type VpnCoreId =
  | 'xray'
  | 'singbox'
  | 'wireguard'
  | 'amneziawg'
  | 'openvpn'
  | 'hysteria2'
  | 'tuic'
  | 'shadowsocks'
  | 'naiveproxy'
  | 'tor';

export type ServerPresetId =
  | 'gaming'
  | 'instagram'
  | 'youtube'
  | 'ai_trade'
  | 'anti_censor'
  | 'download';

export type UserStatus = 'active' | 'limited' | 'expired' | 'disabled' | 'on_hold';

export type TrafficResetStrategy = 'no_reset' | 'day' | 'week' | 'month' | 'year';

export interface InboundHost {
  id: string;
  remark: string;
  address: string;
  port: number;
  sni: string;
  hostHeader: string;
  path: string;
  security: 'inbound_default' | 'tls' | 'none';
  alpn: string;
  fingerprint: string;
  fragment: string;
  enabled: boolean;
}

export interface InboundConfig {
  id: string;
  tag: string;
  coreId: VpnCoreId;
  protocol: string;
  listen: string;
  port: number;
  transport: string;
  security: string;
  sni: string;
  enabled: boolean;
  hosts: InboundHost[];
}

export interface VpnCoreConfig {
  id: VpnCoreId;
  name: string;
  engineLabel: string;
  protocols: string[];
  enabled: boolean;
  defaultPort: number;
  transport: string;
  security: 'reality' | 'tls' | 'noise' | 'quic' | 'tls-crypt' | 'none';
  sni: string;
  publicKey?: string;
  privateKey?: string;
  shortId?: string;
  fingerprint: 'chrome' | 'firefox' | 'safari' | 'ios' | 'android' | 'random';
  fragmentEnabled: boolean;
  fragmentLength: string;
  fragmentInterval: string;
  muxEnabled: boolean;
  upMbps: number;
  downMbps: number;
  obfsPassword?: string;
  awgParams?: {
    jc: number;
    jmin: number;
    jmax: number;
    s1: number;
    s2: number;
    h1: number;
    h2: number;
    h3: number;
    h4: number;
  };
  ovpnParams?: {
    proto: 'udp' | 'tcp';
    cipher: 'AES-256-GCM' | 'CHACHA20-POLY1305';
    dco: boolean;
    mtu: number;
  };
  activeConnections: number;
  description: string;
}

export interface ServerNode {
  id: string;
  name: string;
  countryCode: string;
  countryName: string;
  city: string;
  ip: string;
  domain: string;
  role: 'exit' | 'relay' | 'gaming_edge' | 'streaming_edge';
  status: 'online' | 'maintenance' | 'offline';
  pingMs: number;
  cpuUsage: number;
  ramUsage: number;
  bandwidthUsedTb: number;
  bandwidthLimitTb: number;
  activeUsers: number;
  supportedCores: VpnCoreId[];
  warpEnabled: boolean;
  bbrEnabled: boolean;
  tunnelFrom?: string;
}

export interface VpnUser {
  id: string;
  username: string;
  uuid: string;
  emailNote: string;
  status: UserStatus;
  preset: ServerPresetId;
  cores: VpnCoreId[];
  nodeIds: string[];
  usedTrafficGb: number;
  dataLimitGb: number; // 0 = unlimited
  trafficResetStrategy: TrafficResetStrategy;
  expireAt: string; // ISO date string
  onHold: boolean;
  onHoldDays: number;
  maxDevices: number;
  onlineDevices: number;
  subToken: string;
  resellerId: string;
  createdAt: string;
}

export interface SpecializedProfile {
  id: ServerPresetId;
  titleKey: string;
  subtitleKey: string;
  recommendedCores: VpnCoreId[];
  dnsPrimary: string;
  dnsFallback: string;
  mtu: number;
  routingRules: string[];
  adBlock: boolean;
  warpExit: boolean;
  udpRelay: boolean;
  fragmentBypass: boolean;
  cleanIpOnly: boolean;
  targetApps: string[];
  pingTargetMs: string;
}

export interface SubClientApp {
  id: string;
  name: string;
  platform: 'Android' | 'iOS' | 'Windows' | 'macOS' | 'Linux';
  schemePrefix: string;
  downloadUrl: string;
  enabled: boolean;
}

export interface SubPageConfig {
  templateName: string;
  brandTitle: string;
  brandSubtitle: string;
  themeStyle: 'obsidian' | 'emerald' | 'daylight' | 'minimal';
  accentColor: string;
  bannerImage: string;
  avatarImage: string;
  showBanner: boolean;
  showQrCode: boolean;
  showNodePing: boolean;
  showJalaliDate: boolean;
  showUsageBar: boolean;
  showIndividualLinks: boolean;
  showClientDownloads: boolean;
  resellerName: string;
  resellerBadgeText: string;
  resellerBio: string;
  announcementText: string;
  supportTelegram: string;
  supportWhatsapp: string;
  telegramChannel: string;
  websiteUrl: string;
  renewalNotice: string;
  tutorialSteps: string[];
  clientApps: SubClientApp[];
}

export interface Reseller {
  id: string;
  name: string;
  username: string;
  telegramId: string;
  trafficQuotaGb: number;
  trafficUsedGb: number;
  maxUsers: number;
  activeUsers: number;
  balanceUsd: number;
  commissionPercent: number;
  canCustomizeSub: boolean;
  status: 'active' | 'suspended';
  note: string;
}

export interface BillingPlan {
  id: string;
  name: string;
  preset: ServerPresetId;
  trafficGb: number;
  durationDays: number;
  maxDevices: number;
  priceUsd: number;
  priceIrrToman: number;
  popular?: boolean;
}

export interface SystemSettings {
  panelDomain: string;
  subDomain: string;
  panelPort: number;
  customLoginPath: string;
  twoFactorEnabled: boolean;
  autoBackupHours: number;
  telegramBotEnabled: boolean;
  telegramBotToken: string;
  telegramAdminChatId: string;
  telegramChannelRequired: string;
  paymentCardNumber: string;
  paymentUsdtTrc20: string;
  defaultTargetCountry: string;
  warpLicenseKey: string;
  geoDirectCountries: string[];
  blockAdsAndMalware: boolean;
}

export interface PromoCode {
  id: string;
  code: string;
  discountPercent: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
}

export interface BotOrder {
  id: string;
  telegramUserId: string;
  telegramUsername: string;
  planId: string;
  planName: string;
  amountToman: number;
  paymentMethod: 'card_to_card' | 'zarinpal' | 'zibal' | 'nowpayments' | 'wallet';
  receiptNote: string;
  status: 'pending' | 'approved' | 'rejected';
  createdUserSubToken?: string;
  createdAt: string;
}

export interface ShopBotConfig {
  enabled: boolean;
  botUsername: string;
  welcomeMessage: string;
  forceJoinEnabled: boolean;
  forceJoinChannel: string;
  testAccountEnabled: boolean;
  testAccountMb: number;
  testAccountHours: number;
  configPrefix: string;
  referralPercent: number;
  supportUsername: string;
  cardToCardEnabled: boolean;
  cardHolderName: string;
  zarinpalMerchantId: string;
  zarinpalEnabled: boolean;
  zibalMerchantId: string;
  zibalEnabled: boolean;
  nowPaymentsApiKey: string;
  nowPaymentsEnabled: boolean;
  webhookRegistered: boolean;
  promoCodes: PromoCode[];
  orders: BotOrder[];
  botCustomersCount: number;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actor: string;
  detail: string;
  timestamp: string;
}

export interface RealServerMetrics {
  hostname: string;
  platform: string;
  arch: string;
  cpuModel: string;
  cpuCores: number;
  loadAvg1m: number;
  memTotalGb: number;
  memUsedGb: number;
  memUsagePercent: number;
  uptimeSeconds: number;
  nodeVersion: string;
  dbSizeKb: number;
  totalUsers: number;
  activeUsers: number;
  totalAllocatedTrafficGb: number;
  totalConsumedTrafficGb: number;
  onlineNodes: number;
  totalNodes: number;
  enabledCores: number;
  totalCores: number;
}
