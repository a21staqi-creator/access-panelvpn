import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Cpu,
  ExternalLink,
  Globe,
  Heart,
  LayoutDashboard,
  Menu,
  Moon,
  Palette,
  ServerCog,
  Settings,
  Sliders,
  Sun,
  UserCheck,
  Users,
  Wand2,
  Webhook,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ApiAndLogsView } from './components/ApiAndLogsView';
import { CoresView } from './components/CoresView';
import { DashboardView } from './components/DashboardView';
import { EasyWizardView } from './components/EasyWizardView';
import { InboundsView } from './components/InboundsView';
import { NodesView } from './components/NodesView';
import { ResellersView } from './components/ResellersView';
import { SettingsView } from './components/SettingsView';
import { SpecializedView } from './components/SpecializedView';
import { SubPagePreviewCard } from './components/SubPagePreviewCard';
import { SubStudioView } from './components/SubStudioView';
import { TelegramBotView } from './components/TelegramBotView';
import { UsersView } from './components/UsersView';
import {
  INITIAL_BOT_CONFIG,
  INITIAL_CORES,
  INITIAL_INBOUNDS,
  INITIAL_NODES,
  INITIAL_PLANS,
  INITIAL_RESELLERS,
  INITIAL_SETTINGS,
  INITIAL_SPECIALIZED_PROFILES,
  INITIAL_SUB_CONFIG,
  INITIAL_USERS,
} from './data/initialState';
import { getLangMeta, SUPPORTED_LANGUAGES, t } from './i18n/translations';
import {
  AuditLogEntry,
  BillingPlan,
  InboundConfig,
  LanguageCode,
  NavSection,
  RealServerMetrics,
  Reseller,
  ServerNode,
  ServerPresetId,
  ShopBotConfig,
  SpecializedProfile,
  SubPageConfig,
  SystemSettings,
  VpnCoreConfig,
  VpnUser,
} from './types/vpn';
import { downloadTextFile } from './utils/configGenerators';

const VALID_ROUTES: NavSection[] = [
  'dashboard',
  'wizard',
  'users',
  'inbounds',
  'cores',
  'specialized',
  'nodes',
  'substudio',
  'bot',
  'resellers',
  'api',
  'settings',
];

function parseHashRoute(): { section: NavSection; standaloneSubToken: string | null } {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash.startsWith('sub/')) {
    return { section: 'users', standaloneSubToken: hash.slice(4) };
  }
  if (VALID_ROUTES.includes(hash as NavSection)) {
    return { section: hash as NavSection, standaloneSubToken: null };
  }
  return { section: 'dashboard', standaloneSubToken: null };
}

async function syncEndpoint(url: string, method: string, body?: unknown) {
  try {
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // offline or transient error
  }
}

export default function App() {
  const initialRoute = useMemo(() => parseHashRoute(), []);

  const [lang, setLang] = useState<LanguageCode>(() => {
    return (localStorage.getItem('access_lang') as LanguageCode) || 'fa';
  });
  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('access_dark');
    return saved === null ? true : saved === 'true';
  });

  const [activeNav, setActiveNav] = useState<NavSection>(initialRoute.section);
  const [standaloneSubToken, setStandaloneSubToken] = useState<string | null>(
    initialRoute.standaloneSubToken
  );
  const [wizardPreset, setWizardPreset] = useState<ServerPresetId>('gaming');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [users, setUsers] = useState<VpnUser[]>(INITIAL_USERS);
  const [inbounds, setInbounds] = useState<InboundConfig[]>(INITIAL_INBOUNDS);
  const [cores, setCores] = useState<VpnCoreConfig[]>(INITIAL_CORES);
  const [nodes, setNodes] = useState<ServerNode[]>(INITIAL_NODES);
  const [profiles, setProfiles] = useState<SpecializedProfile[]>(INITIAL_SPECIALIZED_PROFILES);
  const [subConfig, setSubConfig] = useState<SubPageConfig>(INITIAL_SUB_CONFIG);
  const [resellers, setResellers] = useState<Reseller[]>(INITIAL_RESELLERS);
  const [plans] = useState<BillingPlan[]>(INITIAL_PLANS);
  const [settings, setSettings] = useState<SystemSettings>(INITIAL_SETTINGS);
  const [botConfig, setBotConfig] = useState<ShopBotConfig>(INITIAL_BOT_CONFIG as ShopBotConfig);
  const [metrics, setMetrics] = useState<RealServerMetrics | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [previewSubUser, setPreviewSubUser] = useState<VpnUser | null>(null);

  const langMeta = getLangMeta(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = langMeta.dir;
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('access_lang', lang);
    localStorage.setItem('access_dark', String(dark));
  }, [lang, langMeta.dir, dark]);

  // Load real server-side state & OS metrics on boot + refresh OS metrics every 15s
  useEffect(() => {
    let active = true;
    const loadState = async () => {
      try {
        const res = await fetch('/api/state');
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (data.users) setUsers(data.users);
        if (data.inbounds) setInbounds(data.inbounds);
        if (data.cores) setCores(data.cores);
        if (data.nodes) setNodes(data.nodes);
        if (data.profiles) setProfiles(data.profiles);
        if (data.subConfig) setSubConfig(data.subConfig);
        if (data.resellers) setResellers(data.resellers);
        if (data.settings) setSettings(data.settings);
        if (data.botConfig) setBotConfig(data.botConfig);
        if (data.metrics) setMetrics(data.metrics);
        if (data.auditLogs) setAuditLogs(data.auditLogs);
      } catch {
        // fallback to initial state if server unreachable
      }
    };
    loadState();

    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/system/metrics');
        if (res.ok && active) {
          setMetrics(await res.json());
        }
      } catch {
        // ignore
      }
    }, 15000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setActiveNav(next.section);
      setStandaloneSubToken(next.standaloneSubToken);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = (section: NavSection, preset?: ServerPresetId) => {
    if (preset) setWizardPreset(preset);
    setStandaloneSubToken(null);
    setActiveNav(section);
    window.location.hash = `#/${section}`;
    setMobileMenuOpen(false);
  };

  const openStandaloneSubPage = (user: VpnUser) => {
    setPreviewSubUser(null);
    setStandaloneSubToken(user.subToken);
    window.location.hash = `#/sub/${user.subToken}`;
  };

  const handleExportBackup = async () => {
    try {
      const res = await fetch('/api/backup/export');
      if (res.ok) {
        const text = await res.text();
        downloadTextFile(`access-limoo-backup-${new Date().toISOString().slice(0, 10)}.json`, text);
        return;
      }
    } catch {
      // fallback client export
    }
    const payload = { users, inbounds, cores, nodes, profiles, subConfig, resellers, settings, botConfig };
    downloadTextFile(`access-limoo-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2));
  };

  const handleImportBackup = async (jsonText: string) => {
    try {
      const data = JSON.parse(jsonText);
      const res = await fetch('/api/backup/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const result = await res.json();
        const s = result.state;
        if (s.users) setUsers(s.users);
        if (s.inbounds) setInbounds(s.inbounds);
        if (s.cores) setCores(s.cores);
        if (s.nodes) setNodes(s.nodes);
        if (s.profiles) setProfiles(s.profiles);
        if (s.subConfig) setSubConfig(s.subConfig);
        if (s.resellers) setResellers(s.resellers);
        if (s.settings) setSettings(s.settings);
        if (s.botConfig) setBotConfig(s.botConfig);
      }
    } catch {
      // ignore invalid json
    }
  };

  // Dedicated standalone Customer Subscription Page route (#/sub/<token>)
  if (standaloneSubToken) {
    const targetUser =
      users.find((u) => u.subToken === standaloneSubToken) ?? users[0] ?? INITIAL_USERS[0];
    return (
      <div className="min-h-screen bg-zinc-100 dark:bg-[#070709] text-zinc-950 dark:text-zinc-100 py-8 px-4">
        <div className="max-w-xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => handleNavigate('users')}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] px-3 py-1.5 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {lang === 'fa' ? 'بازگشت به پنل مدیریت Access' : 'Back to Access Admin'}
              </span>
            </button>
            <span className="text-xs text-zinc-500 font-mono-tabular">
              /sub/{targetUser.subToken}
            </span>
          </div>

          <SubPagePreviewCard
            lang={lang}
            user={targetUser}
            subConfig={subConfig}
            nodes={nodes}
            cores={cores}
            settings={settings}
          />

          <p className="text-center text-xs text-zinc-500 flex items-center justify-center gap-1.5 pt-2">
            <span>Access</span>
            <span aria-hidden="true">·</span>
            <span>{t(lang, 'madeByLimoo')}</span>
          </p>
        </div>
      </div>
    );
  }

  const navGroups: {
    groupLabelFa: string;
    groupLabelEn: string;
    items: {
      id: NavSection;
      labelKey: string;
      icon: React.ComponentType<{ className?: string }>;
    }[];
  }[] = [
    {
      groupLabelFa: 'مدیریت سرویس',
      groupLabelEn: 'Service Control',
      items: [
        { id: 'dashboard', labelKey: 'nav_dashboard', icon: LayoutDashboard },
        { id: 'wizard', labelKey: 'nav_wizard', icon: Wand2 },
        { id: 'users', labelKey: 'nav_users', icon: Users },
      ],
    },
    {
      groupLabelFa: 'زیرساخت و هسته‌ها',
      groupLabelEn: 'Cores & Network',
      items: [
        { id: 'inbounds', labelKey: 'nav_inbounds', icon: ServerCog },
        { id: 'cores', labelKey: 'nav_cores', icon: Cpu },
        { id: 'specialized', labelKey: 'nav_specialized', icon: Sliders },
        { id: 'nodes', labelKey: 'nav_nodes', icon: Globe },
      ],
    },
    {
      groupLabelFa: 'فروش، ربات و اشتراک',
      groupLabelEn: 'Storefront & Bot',
      items: [
        { id: 'bot', labelKey: 'nav_bot', icon: Bot },
        { id: 'substudio', labelKey: 'nav_substudio', icon: Palette },
        { id: 'resellers', labelKey: 'nav_resellers', icon: UserCheck },
      ],
    },
    {
      groupLabelFa: 'توسعه‌دهنده و سرور',
      groupLabelEn: 'System & API',
      items: [
        { id: 'api', labelKey: 'nav_api', icon: Webhook },
        { id: 'settings', labelKey: 'nav_settings', icon: Settings },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);
  const activeNavLabel = t(
    lang,
    allNavItems.find((n) => n.id === activeNav)?.labelKey ?? 'nav_dashboard'
  );

  const BrandMark = () => (
    <svg width="30" height="30" viewBox="0 0 32 32" fill="none" className="shrink-0">
      <rect width="32" height="32" rx="9" fill="#FACC15" />
      <path
        d="M16 6.5L24.5 24H20.8L19 20.2H13L11.2 24H7.5L16 6.5ZM16 12.2L14.1 16.8H17.9L16 12.2Z"
        fill="#09090B"
      />
    </svg>
  );

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] text-zinc-950 dark:bg-[#09090B] dark:text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-e border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0D0D10] z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-zinc-200 dark:border-zinc-800/90">
          <BrandMark />
          <span className="text-lg font-bold tracking-tight whitespace-nowrap">
            {t(lang, 'brandName')}
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          {navGroups.map((group) => (
            <div key={group.groupLabelEn} className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                {lang === 'fa' ? group.groupLabelFa : group.groupLabelEn}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-yellow-400 text-zinc-950 font-semibold'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-zinc-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t(lang, item.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Language, Theme & Limoo Attribution */}
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800/90 space-y-2">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as LanguageCode)}
            aria-label="Language"
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111115] px-3 py-2 text-xs text-zinc-800 dark:text-zinc-200 cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.flag} · {l.nativeName}
              </option>
            ))}
          </select>

          <button
            onClick={() => setDark((d) => !d)}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
          >
            {dark ? <Sun className="h-3.5 w-3.5 text-yellow-400" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{dark ? t(lang, 'theme_light') : t(lang, 'theme_dark')}</span>
          </button>

          <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            <Heart className="h-3 w-3 text-yellow-400 fill-yellow-400 shrink-0" />
            <span>{t(lang, 'madeByLimoo')}</span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-64 max-w-[80vw] bg-white dark:bg-[#0D0D10] h-full flex flex-col border-e border-zinc-200 dark:border-zinc-800 z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <span className="font-bold text-base">{t(lang, 'brandName')}</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
              {navGroups.map((group) => (
                <div key={group.groupLabelEn} className="space-y-1">
                  <div className="px-3 pb-1 text-[11px] text-zinc-400">
                    {lang === 'fa' ? group.groupLabelFa : group.groupLabelEn}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeNav === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleNavigate(item.id)}
                        className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium ${
                          active
                            ? 'bg-yellow-400 text-zinc-950 font-semibold'
                            : 'text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{t(lang, item.labelKey)}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
            <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as LanguageCode)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111115] px-3 py-2 text-xs"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} · {l.nativeName}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setDark((d) => !d)}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs font-medium"
              >
                {dark ? <Sun className="h-3.5 w-3.5 text-yellow-400" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{dark ? t(lang, 'theme_light') : t(lang, 'theme_dark')}</span>
              </button>
              <div className="pt-1 text-center text-[11px] text-zinc-500">
                {t(lang, 'madeByLimoo')}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col lg:ps-64 min-w-0">
        {/* Top Bar */}
        <header className="h-16 sticky top-0 z-20 border-b border-zinc-200 dark:border-zinc-800/90 bg-white/90 dark:bg-[#09090B]/90 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400 truncate">
              <span className="font-bold text-zinc-950 dark:text-zinc-50 whitespace-nowrap">
                {t(lang, 'brandName')}
              </span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{activeNavLabel}</span>
            </div>
          </div>

          <button
            onClick={() => handleNavigate('wizard')}
            className="rounded-xl bg-yellow-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-yellow-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(lang, 'cta_quickCreate')}
          </button>
        </header>

        {/* Multi-Page Animated Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeNav}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeNav === 'dashboard' && (
                <DashboardView
                  lang={lang}
                  users={users}
                  nodes={nodes}
                  cores={cores}
                  metrics={metrics}
                  auditLogs={auditLogs}
                  onNavigate={handleNavigate}
                />
              )}

              {activeNav === 'wizard' && (
                <EasyWizardView
                  key={wizardPreset}
                  lang={lang}
                  initialPreset={wizardPreset}
                  nodes={nodes}
                  cores={cores}
                  profiles={profiles}
                  subConfig={subConfig}
                  settings={settings}
                  onCreateUser={(newUser) => {
                    setUsers((prev) => [newUser, ...prev]);
                    syncEndpoint('/api/users', 'POST', newUser);
                  }}
                  onPreviewUserSub={(user) => setPreviewSubUser(user)}
                />
              )}

              {activeNav === 'users' && (
                <UsersView
                  lang={lang}
                  users={users}
                  settings={settings}
                  showJalaliDate={subConfig.showJalaliDate}
                  onUpdateUsers={(next) => {
                    setUsers(next);
                    syncEndpoint('/api/users', 'PUT', { users: next });
                  }}
                  onOpenWizard={() => handleNavigate('wizard')}
                  onPreviewUserSub={(user) => setPreviewSubUser(user)}
                />
              )}

              {activeNav === 'inbounds' && (
                <InboundsView
                  lang={lang}
                  inbounds={inbounds}
                  onUpdateInbounds={(next) => {
                    setInbounds(next);
                    syncEndpoint('/api/inbounds', 'PUT', { inbounds: next });
                  }}
                />
              )}

              {activeNav === 'cores' && (
                <CoresView
                  lang={lang}
                  cores={cores}
                  sampleUser={users[0] ?? INITIAL_USERS[0]}
                  sampleNode={nodes[0] ?? INITIAL_NODES[0]}
                  onUpdateCore={(updated) => {
                    const next = cores.map((c) => (c.id === updated.id ? updated : c));
                    setCores(next);
                    syncEndpoint('/api/cores', 'PUT', { cores: next });
                  }}
                />
              )}

              {activeNav === 'specialized' && (
                <SpecializedView
                  lang={lang}
                  profiles={profiles}
                  onUpdateProfile={(updated) => {
                    const next = profiles.map((p) => (p.id === updated.id ? updated : p));
                    setProfiles(next);
                    syncEndpoint('/api/profiles', 'PUT', { profiles: next });
                  }}
                  onLaunchPreset={(preset) => handleNavigate('wizard', preset)}
                />
              )}

              {activeNav === 'nodes' && (
                <NodesView
                  lang={lang}
                  nodes={nodes}
                  onUpdateNodes={(next) => {
                    setNodes(next);
                    syncEndpoint('/api/nodes', 'PUT', { nodes: next });
                  }}
                />
              )}

              {activeNav === 'bot' && (
                <TelegramBotView
                  lang={lang}
                  botConfig={botConfig}
                  settings={settings}
                  plans={plans}
                  onUpdateBotConfig={(next) => {
                    setBotConfig(next);
                    syncEndpoint('/api/bot-config', 'PUT', { botConfig: next });
                  }}
                  onUpdateSettings={(next) => {
                    setSettings(next);
                    syncEndpoint('/api/settings', 'PUT', { settings: next });
                  }}
                  onUserProvisioned={(user) => setUsers((prev) => [user, ...prev])}
                />
              )}

              {activeNav === 'substudio' && (
                <SubStudioView
                  lang={lang}
                  subConfig={subConfig}
                  onUpdateSubConfig={(next) => {
                    setSubConfig(next);
                    syncEndpoint('/api/sub-config', 'PUT', { subConfig: next });
                  }}
                  previewUser={users[0] ?? INITIAL_USERS[0]}
                  nodes={nodes}
                  cores={cores}
                  settings={settings}
                />
              )}

              {activeNav === 'resellers' && (
                <ResellersView
                  lang={lang}
                  resellers={resellers}
                  plans={plans}
                  settings={settings}
                  onUpdateResellers={(next) => {
                    setResellers(next);
                    syncEndpoint('/api/resellers', 'PUT', { resellers: next });
                  }}
                  onUpdateSettings={(next) => {
                    setSettings(next);
                    syncEndpoint('/api/settings', 'PUT', { settings: next });
                  }}
                />
              )}

              {activeNav === 'api' && <ApiAndLogsView lang={lang} settings={settings} />}

              {activeNav === 'settings' && (
                <SettingsView
                  lang={lang}
                  onChangeLang={setLang}
                  settings={settings}
                  onUpdateSettings={(next) => {
                    setSettings(next);
                    syncEndpoint('/api/settings', 'PUT', { settings: next });
                  }}
                  onExportBackup={handleExportBackup}
                  onImportBackup={handleImportBackup}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="px-4 sm:px-8 py-4 border-t border-zinc-200 dark:border-zinc-800/90 text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center justify-between gap-2">
          <span>
            {t(lang, 'brandName')} · {t(lang, 'madeByLimoo')}
          </span>
          <span className="font-mono-tabular">
            Xray · Sing-box · WireGuard · AmneziaWG · OpenVPN · Hysteria2 · TUIC
          </span>
        </footer>
      </div>

      {/* Live Customer Subscription Page Modal with Standalone Route Launcher */}
      {previewSubUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
          <div className="relative w-full max-w-md my-8">
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                onClick={() => setPreviewSubUser(null)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
                <span>{t(lang, 'close')}</span>
              </button>
              <button
                onClick={() => openStandaloneSubPage(previewSubUser)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-yellow-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-yellow-300 cursor-pointer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>
                  {lang === 'fa'
                    ? 'باز کردن صفحه مستقل (/sub)'
                    : 'Open Standalone Page (/sub)'}
                </span>
              </button>
            </div>
            <SubPagePreviewCard
              lang={lang}
              user={previewSubUser}
              subConfig={subConfig}
              nodes={nodes}
              cores={cores}
              settings={settings}
            />
          </div>
        </div>
      )}
    </div>
  );
}
