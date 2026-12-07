import fs from 'fs';
import os from 'os';
import path from 'path';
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
} from '../data/initialState.ts';
import type {
  AuditLogEntry,
  BillingPlan,
  InboundConfig,
  RealServerMetrics,
  Reseller,
  ServerNode,
  ShopBotConfig,
  SpecializedProfile,
  SubPageConfig,
  SystemSettings,
  VpnCoreConfig,
  VpnUser,
} from '../types/vpn.ts';

export interface AccessDatabase {
  users: VpnUser[];
  inbounds: InboundConfig[];
  cores: VpnCoreConfig[];
  nodes: ServerNode[];
  profiles: SpecializedProfile[];
  subConfig: SubPageConfig;
  resellers: Reseller[];
  plans: BillingPlan[];
  settings: SystemSettings;
  botConfig: ShopBotConfig;
  botCustomers: { chatId: string; username: string; testUsed: boolean; walletToman: number; joinedAt: string }[];
  auditLogs: AuditLogEntry[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'access-db.json');

function ensureDbDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function createInitialDb(): AccessDatabase {
  return {
    users: INITIAL_USERS,
    inbounds: INITIAL_INBOUNDS,
    cores: INITIAL_CORES,
    nodes: INITIAL_NODES,
    profiles: INITIAL_SPECIALIZED_PROFILES,
    subConfig: INITIAL_SUB_CONFIG,
    resellers: INITIAL_RESELLERS,
    plans: INITIAL_PLANS,
    settings: INITIAL_SETTINGS,
    botConfig: INITIAL_BOT_CONFIG as ShopBotConfig,
    botCustomers: [],
    auditLogs: [
      {
        id: `log-${Date.now()}`,
        action: 'SYSTEM_BOOT',
        actor: 'Access Core',
        detail: `Initialized database on ${os.hostname()} (${os.platform()} ${os.arch()})`,
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

let cachedDb: AccessDatabase | null = null;

export function readDb(): AccessDatabase {
  if (cachedDb) return cachedDb;
  ensureDbDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<AccessDatabase>;
      const defaults = createInitialDb();
      cachedDb = {
        users: parsed.users ?? defaults.users,
        inbounds: parsed.inbounds ?? defaults.inbounds,
        cores: parsed.cores ?? defaults.cores,
        nodes: parsed.nodes ?? defaults.nodes,
        profiles: parsed.profiles ?? defaults.profiles,
        subConfig: parsed.subConfig ?? defaults.subConfig,
        resellers: parsed.resellers ?? defaults.resellers,
        plans: parsed.plans ?? defaults.plans,
        settings: parsed.settings ?? defaults.settings,
        botConfig: parsed.botConfig ?? defaults.botConfig,
        botCustomers: parsed.botCustomers ?? [],
        auditLogs: parsed.auditLogs ?? defaults.auditLogs,
      };
      return cachedDb;
    } catch {
      cachedDb = createInitialDb();
      writeDb(cachedDb);
      return cachedDb;
    }
  }
  cachedDb = createInitialDb();
  writeDb(cachedDb);
  return cachedDb;
}

export function writeDb(db: AccessDatabase): void {
  ensureDbDir();
  cachedDb = db;
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

export function appendAuditLog(action: string, actor: string, detail: string): AuditLogEntry {
  const db = readDb();
  const entry: AuditLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action,
    actor,
    detail,
    timestamp: new Date().toISOString(),
  };
  db.auditLogs = [entry, ...db.auditLogs].slice(0, 120);
  writeDb(db);
  return entry;
}

export function getRealServerMetrics(): RealServerMetrics {
  const db = readDb();
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  let dbSizeKb = 0;
  try {
    if (fs.existsSync(DB_FILE)) {
      dbSizeKb = Math.round(fs.statSync(DB_FILE).size / 1024);
    }
  } catch {
    dbSizeKb = 0;
  }

  return {
    hostname: os.hostname(),
    platform: os.platform(),
    arch: os.arch(),
    cpuModel: cpus[0]?.model ?? 'CPU',
    cpuCores: cpus.length,
    loadAvg1m: Number((os.loadavg()[0] ?? 0).toFixed(2)),
    memTotalGb: Number((totalMem / 1024 / 1024 / 1024).toFixed(2)),
    memUsedGb: Number((usedMem / 1024 / 1024 / 1024).toFixed(2)),
    memUsagePercent: Math.round((usedMem / totalMem) * 100),
    uptimeSeconds: Math.round(os.uptime()),
    nodeVersion: process.version,
    dbSizeKb,
    totalUsers: db.users.length,
    activeUsers: db.users.filter((u) => u.status === 'active').length,
    totalAllocatedTrafficGb: db.users.reduce((acc, u) => acc + u.dataLimitGb, 0),
    totalConsumedTrafficGb: Number(
      db.users.reduce((acc, u) => acc + u.usedTrafficGb, 0).toFixed(2)
    ),
    onlineNodes: db.nodes.filter((n) => n.status === 'online').length,
    totalNodes: db.nodes.length,
    enabledCores: db.cores.filter((c) => c.enabled).length,
    totalCores: db.cores.length,
  };
}
