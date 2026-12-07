import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  appendAuditLog,
  getRealServerMetrics,
  readDb,
  writeDb,
} from './src/server/store.ts';
import {
  approveBotOrder,
  handleTelegramWebhookUpdate,
  provisionBotVpnUser,
  registerTelegramWebhook,
  sendTelegramMessage,
  testTelegramConnection,
} from './src/server/telegramBot.ts';
import {
  buildOpenVpnConf,
  buildSingboxJsonConfig,
  buildWireGuardConf,
  generateCoreLinkForNode,
  generateSubToken,
} from './src/utils/configGenerators.ts';

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // 1. Real System Metrics & State
  app.get('/api/state', (_req, res) => {
    const db = readDb();
    res.json({
      ...db,
      metrics: getRealServerMetrics(),
    });
  });

  app.get('/api/system/metrics', (_req, res) => {
    res.json(getRealServerMetrics());
  });

  // 2. Users CRUD
  app.post('/api/users', (req, res) => {
    const db = readDb();
    const user = req.body;
    db.users = [user, ...db.users];
    writeDb(db);
    appendAuditLog('USER_CREATED', 'Admin', `Created ${user.username} (${user.preset})`);
    res.status(201).json(user);
  });

  app.put('/api/users', (req, res) => {
    const db = readDb();
    db.users = req.body.users ?? db.users;
    writeDb(db);
    appendAuditLog('USERS_UPDATED', 'Admin', `Updated user records (${db.users.length} total)`);
    res.json({ ok: true, users: db.users });
  });

  app.post('/api/users/:id/reset', (req, res) => {
    const db = readDb();
    db.users = db.users.map((u) =>
      u.id === req.params.id
        ? { ...u, usedTrafficGb: 0, status: u.status === 'limited' ? 'active' : u.status }
        : u
    );
    writeDb(db);
    appendAuditLog('TRAFFIC_RESET', 'Admin', `Reset traffic for user ID ${req.params.id}`);
    res.json({ ok: true, users: db.users });
  });

  app.post('/api/users/:id/revoke', (req, res) => {
    const db = readDb();
    db.users = db.users.map((u) =>
      u.id === req.params.id ? { ...u, subToken: generateSubToken() } : u
    );
    writeDb(db);
    appendAuditLog('SUB_REVOKED', 'Admin', `Rotated sub token for user ID ${req.params.id}`);
    res.json({ ok: true, users: db.users });
  });

  // 3. Inbounds, Cores, Nodes, Profiles, SubConfig, Resellers, Settings
  app.put('/api/inbounds', (req, res) => {
    const db = readDb();
    db.inbounds = req.body.inbounds;
    writeDb(db);
    appendAuditLog('INBOUNDS_UPDATED', 'Admin', `Saved ${db.inbounds.length} inbound definitions`);
    res.json({ ok: true });
  });

  app.put('/api/cores', (req, res) => {
    const db = readDb();
    db.cores = req.body.cores;
    writeDb(db);
    appendAuditLog('CORES_UPDATED', 'Admin', 'Updated VPN core parameters');
    res.json({ ok: true });
  });

  app.put('/api/nodes', (req, res) => {
    const db = readDb();
    db.nodes = req.body.nodes;
    writeDb(db);
    appendAuditLog('NODES_UPDATED', 'Admin', `Updated node fleet (${db.nodes.length} nodes)`);
    res.json({ ok: true });
  });

  app.put('/api/profiles', (req, res) => {
    const db = readDb();
    db.profiles = req.body.profiles;
    writeDb(db);
    appendAuditLog('PROFILES_UPDATED', 'Admin', 'Updated specialized routing profiles');
    res.json({ ok: true });
  });

  app.put('/api/sub-config', (req, res) => {
    const db = readDb();
    db.subConfig = req.body.subConfig;
    writeDb(db);
    appendAuditLog('SUB_STUDIO_SAVED', 'Admin', 'Updated Subscription Page Studio template');
    res.json({ ok: true });
  });

  app.put('/api/resellers', (req, res) => {
    const db = readDb();
    db.resellers = req.body.resellers;
    writeDb(db);
    appendAuditLog('RESELLERS_UPDATED', 'Admin', `Updated ${db.resellers.length} resellers`);
    res.json({ ok: true });
  });

  app.put('/api/plans', (req, res) => {
    const db = readDb();
    db.plans = req.body.plans;
    writeDb(db);
    appendAuditLog('PLANS_UPDATED', 'Admin', `Updated ${db.plans.length} sales plans`);
    res.json({ ok: true });
  });

  app.put('/api/settings', (req, res) => {
    const db = readDb();
    db.settings = req.body.settings;
    writeDb(db);
    appendAuditLog('SETTINGS_SAVED', 'Admin', 'Updated system domain, security & WARP settings');
    res.json({ ok: true });
  });

  // 4. God-Tier Telegram Shop Bot Real Endpoints
  app.put('/api/bot-config', (req, res) => {
    const db = readDb();
    db.botConfig = req.body.botConfig;
    writeDb(db);
    appendAuditLog('BOT_CONFIG_SAVED', 'Admin', 'Updated Telegram Shop Bot configuration');
    res.json({ ok: true });
  });

  app.post('/api/bot/test-connection', async (req, res) => {
    try {
      const token = String(req.body?.token ?? readDb().settings.telegramBotToken ?? '');
      const me = await testTelegramConnection(token);
      res.json({ ok: true, bot: me });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed' });
    }
  });

  app.post('/api/bot/set-webhook', async (req, res) => {
    try {
      const db = readDb();
      const token = String(req.body?.token ?? db.settings.telegramBotToken ?? '');
      const webhookUrl = String(
        req.body?.webhookUrl ?? `https://${db.settings.panelDomain}/api/bot/webhook`
      );
      const result = await registerTelegramWebhook(token, webhookUrl);
      res.json({ ok: true, result, webhookUrl });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed' });
    }
  });

  app.post('/api/bot/webhook', async (req, res) => {
    try {
      const result = await handleTelegramWebhookUpdate(req.body ?? {});
      res.json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Webhook error' });
    }
  });

  app.post('/api/bot/orders/simulate', (req, res) => {
    const db = readDb();
    const plan = db.plans.find((p) => p.id === req.body?.planId) ?? db.plans[0];
    const order = {
      id: `ord-${Date.now()}`,
      telegramUserId: String(req.body?.telegramUserId ?? '584920144'),
      telegramUsername: String(req.body?.telegramUsername ?? 'buyer_telegram'),
      planId: plan.id,
      planName: plan.name,
      amountToman: plan.priceIrrToman,
      paymentMethod: (req.body?.paymentMethod ?? 'card_to_card') as 'card_to_card',
      receiptNote: String(req.body?.receiptNote ?? 'رسید کارت به کارت تایید نشده'),
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    db.botConfig.orders = [order, ...db.botConfig.orders];
    writeDb(db);
    appendAuditLog('BOT_ORDER_CREATED', order.telegramUsername, `New order for ${plan.name}`);
    res.json({ ok: true, order });
  });

  app.post('/api/bot/orders/:id/approve', async (req, res) => {
    try {
      const result = await approveBotOrder(req.params.id);
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(404).json({ ok: false, error: err instanceof Error ? err.message : 'Order error' });
    }
  });

  app.post('/api/bot/orders/:id/reject', (req, res) => {
    const db = readDb();
    db.botConfig.orders = db.botConfig.orders.map((o) =>
      o.id === req.params.id ? { ...o, status: 'rejected' } : o
    );
    writeDb(db);
    appendAuditLog('BOT_ORDER_REJECTED', 'Admin', `Rejected order ${req.params.id}`);
    res.json({ ok: true, orders: db.botConfig.orders });
  });

  app.post('/api/bot/test-provision', (req, res) => {
    const db = readDb();
    const user = provisionBotVpnUser({
      usernamePrefix: `${db.botConfig.configPrefix}TEST_`,
      telegramUsername: String(req.body?.telegramUsername ?? 'demo_tester'),
      preset: 'anti_censor',
      trafficGb: Number((db.botConfig.testAccountMb / 1024).toFixed(2)),
      durationDays: 1,
      maxDevices: 1,
    });
    res.json({ ok: true, user });
  });

  app.post('/api/bot/broadcast', async (req, res) => {
    const db = readDb();
    const text = String(req.body?.message ?? '').trim();
    if (!text) return res.status(400).json({ ok: false, error: 'Empty message' });

    let delivered = 0;
    const token = db.settings.telegramBotToken;
    if (token && !token.includes('Sample')) {
      for (const c of db.botCustomers) {
        try {
          await sendTelegramMessage(token, c.chatId, text);
          delivered++;
        } catch {
          // continue loop
        }
      }
    }
    appendAuditLog(
      'BOT_BROADCAST',
      'Admin',
      `Broadcast sent to ${delivered}/${db.botCustomers.length} Telegram users`
    );
    res.json({ ok: true, delivered, totalCustomers: db.botCustomers.length });
  });

  // 5. Real Multi-Format Subscription API (/api/sub/:token)
  app.get('/api/sub/:token', (req, res) => {
    const db = readDb();
    const user = db.users.find((u) => u.subToken === req.params.token);
    if (!user) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    const format = String(req.query.format ?? 'base64').toLowerCase();
    const userNodes = db.nodes.filter((n) => user.nodeIds.includes(n.id));
    const userCores = db.cores.filter((c) => user.cores.includes(c.id));
    const links = userNodes.flatMap((n) =>
      userCores.map((c) => generateCoreLinkForNode(user, c, n, user.preset))
    );

    res.setHeader(
      'Subscription-Userinfo',
      `upload=0; download=${Math.round(user.usedTrafficGb * 1024 ** 3)}; total=${Math.round(user.dataLimitGb * 1024 ** 3)}; expire=${Math.floor(new Date(user.expireAt).getTime() / 1000)}`
    );
    res.setHeader('Profile-Title', db.subConfig.brandTitle);

    if (format === 'singbox') {
      const sbCore = db.cores.find((c) => c.id === 'singbox') ?? db.cores[0];
      const primaryNode = userNodes[0] ?? db.nodes[0];
      return res.type('application/json').send(buildSingboxJsonConfig(user, sbCore, primaryNode, user.preset));
    }
    if (format === 'wg') {
      const wgCore = db.cores.find((c) => c.id === 'wireguard') ?? db.cores[0];
      const primaryNode = userNodes[0] ?? db.nodes[0];
      return res.type('text/plain').send(buildWireGuardConf(user, wgCore, primaryNode, false));
    }
    if (format === 'ovpn') {
      const ovpnCore = db.cores.find((c) => c.id === 'openvpn') ?? db.cores[0];
      const primaryNode = userNodes[0] ?? db.nodes[0];
      return res.type('text/plain').send(buildOpenVpnConf(user, ovpnCore, primaryNode));
    }
    if (format === 'raw') {
      return res.type('text/plain').send(links.map((l) => l.uri).join('\n'));
    }

    const base64Body = Buffer.from(links.map((l) => l.uri).join('\n'), 'utf-8').toString('base64');
    return res.type('text/plain').send(base64Body);
  });

  // 6. Real Ubuntu/Debian VPS Deployment Script Generator
  app.get('/api/vps/install-script', (req, res) => {
    const db = readDb();
    const domain = String(req.query.domain || db.settings.panelDomain || 'panel.example.com');
    const port = Number(req.query.port || db.settings.panelPort || 3000);
    const script = `#!/usr/bin/env bash
set -euo pipefail

echo "=========================================="
echo "  Access VPN Panel Installer (by Limoo)"
echo "=========================================="

apt-get update -y
apt-get install -y curl unzip ufw wireguard openvpn nginx certbot python3-certbot-nginx

# 1. Install Node.js 22 LTS
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

# 2. Install Xray-core, Sing-box & Hysteria2
bash -c "$(curl -L https://github.com/XTLS/Xray-install/raw/main/install-release.sh)" @ install
curl -fsSL https://sing-box.app/gpg.key | gpg --dearmor -o /usr/share/keyrings/sagernet.gpg || true
curl -fsSL https://get.hy2.sh/ | bash || true

# 3. Enable BBR Congestion Control
cat <<EOF >/etc/sysctl.d/99-access-bbr.conf
net.core.default_qdisc=fq
net.ipv4.tcp_congestion_control=bbr
net.ipv4.ip_forward=1
EOF
sysctl --system

# 4. Deploy Access Panel Service
mkdir -p /opt/access-panel
cd /opt/access-panel
npm install --omit=dev

cat <<EOF >/etc/systemd/system/access-panel.service
[Unit]
Description=Access Multi-Core VPN Control Panel (by Limoo)
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/access-panel
Environment=NODE_ENV=production
Environment=PORT=${port}
ExecStart=/usr/bin/npx tsx server.ts
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now access-panel

# 5. Open Firewall Ports
ufw allow 22/tcp
ufw allow 80,443/tcp
ufw allow 443/udp
ufw allow 51820/udp
ufw allow 1194/udp
ufw allow ${port}/tcp
ufw --force enable

echo "Access Panel installed! Domain: https://${domain}:${port}"
`;
    res.type('text/x-shellscript').send(script);
  });

  // 7. Backup Export & Restore
  app.get('/api/backup/export', (_req, res) => {
    const db = readDb();
    res.setHeader('Content-Disposition', 'attachment; filename="access-backup.json"');
    res.json(db);
  });

  app.post('/api/backup/import', (req, res) => {
    try {
      const current = readDb();
      const incoming = req.body;
      writeDb({
        ...current,
        ...incoming,
      });
      appendAuditLog('BACKUP_RESTORED', 'Admin', 'Restored full panel state from JSON backup');
      res.json({ ok: true, state: readDb() });
    } catch (err) {
      res.status(400).json({ ok: false, error: 'Invalid backup payload' });
    }
  });

  // 8. Vite / Static Frontend Serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Access Panel Server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap();
