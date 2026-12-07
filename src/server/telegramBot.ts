import { appendAuditLog, readDb, writeDb } from './store.ts';
import type { BotOrder, VpnUser } from '../types/vpn.ts';
import {
  buildCustomerShareMessage,
  buildUserSubscriptionUrl,
  generateSubToken,
  generateUuid,
} from '../utils/configGenerators.ts';

async function callTelegramApi(token: string, method: string, body?: Record<string, unknown>) {
  const cleanToken = token.trim();
  if (!cleanToken || cleanToken.includes('Sample')) {
    throw new Error('Telegram Bot Token is not configured');
  }
  const res = await fetch(`https://api.telegram.org/bot${cleanToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json()) as { ok: boolean; result?: unknown; description?: string };
  if (!data.ok) {
    throw new Error(data.description || `Telegram API error (${method})`);
  }
  return data.result;
}

export async function testTelegramConnection(token: string) {
  const me = (await callTelegramApi(token, 'getMe')) as {
    id: number;
    username: string;
    first_name: string;
  };
  const db = readDb();
  db.settings.telegramBotToken = token.trim();
  db.botConfig.botUsername = `@${me.username}`;
  writeDb(db);
  appendAuditLog('BOT_VERIFIED', 'Admin', `Connected Telegram Bot @${me.username}`);
  return me;
}

export async function registerTelegramWebhook(token: string, webhookUrl: string) {
  const result = await callTelegramApi(token, 'setWebhook', {
    url: webhookUrl,
    allowed_updates: ['message', 'callback_query'],
  });
  const db = readDb();
  db.botConfig.webhookRegistered = true;
  writeDb(db);
  appendAuditLog('BOT_WEBHOOK_SET', 'Admin', `Registered webhook at ${webhookUrl}`);
  return result;
}

export async function sendTelegramMessage(
  token: string,
  chatId: string | number,
  text: string,
  replyMarkup?: Record<string, unknown>
) {
  return callTelegramApi(token, 'sendMessage', {
    chat_id: chatId,
    text,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export function provisionBotVpnUser(params: {
  usernamePrefix: string;
  telegramUsername: string;
  preset: VpnUser['preset'];
  trafficGb: number;
  durationDays: number;
  maxDevices: number;
}): VpnUser {
  const db = readDb();
  const profile = db.profiles.find((p) => p.id === params.preset) ?? db.profiles[0];
  const cleanHandle = params.telegramUsername.replace(/[^a-zA-Z0-9_]/g, '') || 'tguser';
  const expireAt = new Date();
  expireAt.setDate(expireAt.getDate() + params.durationDays);

  const newUser: VpnUser = {
    id: `usr-${Date.now()}`,
    username: `${params.usernamePrefix}${cleanHandle}_${Math.floor(100 + Math.random() * 900)}`,
    uuid: generateUuid(),
    emailNote: `Telegram Bot · @${cleanHandle}`,
    status: 'active',
    preset: params.preset,
    cores: profile.recommendedCores,
    nodeIds: db.nodes.filter((n) => n.status === 'online').slice(0, 3).map((n) => n.id),
    usedTrafficGb: 0,
    dataLimitGb: params.trafficGb,
    trafficResetStrategy: 'month',
    expireAt: expireAt.toISOString(),
    onHold: false,
    onHoldDays: params.durationDays,
    maxDevices: params.maxDevices,
    onlineDevices: 0,
    subToken: generateSubToken(),
    resellerId: 'res-1',
    createdAt: new Date().toISOString(),
  };

  db.users = [newUser, ...db.users];
  writeDb(db);
  appendAuditLog('BOT_USER_CREATED', 'TelegramBot', `Provisioned ${newUser.username} (${params.trafficGb} GB)`);
  return newUser;
}

export async function approveBotOrder(orderId: string): Promise<{ order: BotOrder; user: VpnUser }> {
  const db = readDb();
  const idx = db.botConfig.orders.findIndex((o) => o.id === orderId);
  if (idx === -1) throw new Error('Order not found');
  const order = db.botConfig.orders[idx];
  const plan = db.plans.find((p) => p.id === order.planId) ?? db.plans[0];

  const user = provisionBotVpnUser({
    usernamePrefix: db.botConfig.configPrefix,
    telegramUsername: order.telegramUsername,
    preset: plan.preset,
    trafficGb: plan.trafficGb,
    durationDays: plan.durationDays,
    maxDevices: plan.maxDevices,
  });

  const updatedOrder: BotOrder = {
    ...order,
    status: 'approved',
    createdUserSubToken: user.subToken,
  };

  const freshDb = readDb();
  freshDb.botConfig.orders[idx] = updatedOrder;
  writeDb(freshDb);

  const subUrl = buildUserSubscriptionUrl(user, freshDb.settings);
  const msg = buildCustomerShareMessage(user, subUrl, freshDb.subConfig, plan.name, 'fa');

  if (freshDb.settings.telegramBotToken && !freshDb.settings.telegramBotToken.includes('Sample')) {
    try {
      await sendTelegramMessage(freshDb.settings.telegramBotToken, order.telegramUserId, msg);
    } catch {
      // Do not fail order approval if Telegram delivery fails
    }
  }

  return { order: updatedOrder, user };
}

export async function handleTelegramWebhookUpdate(update: Record<string, unknown>) {
  const db = readDb();
  const token = db.settings.telegramBotToken;

  const message = update.message as
    | { chat: { id: number }; from?: { id: number; username?: string }; text?: string }
    | undefined;
  const callback = update.callback_query as
    | { id: string; from: { id: number; username?: string }; data?: string; message?: { chat: { id: number } } }
    | undefined;

  const chatId = String(message?.chat.id ?? callback?.message?.chat.id ?? '');
  const username = message?.from?.username ?? callback?.from.username ?? `user_${chatId}`;
  if (!chatId) return { ok: true };

  // Upsert bot customer
  let customer = db.botCustomers.find((c) => c.chatId === chatId);
  if (!customer) {
    customer = {
      chatId,
      username,
      testUsed: false,
      walletToman: 0,
      joinedAt: new Date().toISOString(),
    };
    db.botCustomers.push(customer);
    db.botConfig.botCustomersCount = db.botCustomers.length;
    writeDb(db);
  }

  const mainKeyboard = {
    inline_keyboard: [
      [{ text: 'خرید سرویس ویژه (گیم / اینستا / یوتیوب)', callback_data: 'buy_menu' }],
      [
        { text: 'دریافت تست رایگان', callback_data: 'get_test' },
        { text: 'سرویس‌های من', callback_data: 'my_services' },
      ],
      [
        { text: 'کیف پول و زیرمجموعه‌گیری', callback_data: 'wallet_ref' },
        { text: 'پشتیبانی آنلاین', callback_data: 'support' },
      ],
    ],
  };

  if (message?.text === '/start') {
    await sendTelegramMessage(token, chatId, db.botConfig.welcomeMessage, mainKeyboard);
    return { ok: true };
  }

  if (callback?.data === 'buy_menu') {
    const planButtons = db.plans.map((p) => [
      {
        text: `${p.name} — ${p.priceIrrToman.toLocaleString()} تومان`,
        callback_data: `buy_plan:${p.id}`,
      },
    ]);
    await sendTelegramMessage(token, chatId, 'پلن مورد نظر خود را انتخاب کنید:', {
      inline_keyboard: planButtons,
    });
  } else if (callback?.data?.startsWith('buy_plan:')) {
    const planId = callback.data.split(':')[1];
    const plan = db.plans.find((p) => p.id === planId);
    if (plan) {
      const order: BotOrder = {
        id: `ord-${Date.now()}`,
        telegramUserId: chatId,
        telegramUsername: username,
        planId: plan.id,
        planName: plan.name,
        amountToman: plan.priceIrrToman,
        paymentMethod: 'card_to_card',
        receiptNote: 'در انتظار ارسال رسید کارت به کارت',
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      db.botConfig.orders = [order, ...db.botConfig.orders];
      writeDb(db);
      await sendTelegramMessage(
        token,
        chatId,
        `سفارش شما ثبت شد (${plan.name}).\nمبلغ: ${plan.priceIrrToman.toLocaleString()} تومان\nشماره کارت: ${db.settings.paymentCardNumber} (${db.botConfig.cardHolderName})\nپس از واریز، رسید را ارسال کنید تا ادمین تایید کند.`
      );
    }
  } else if (callback?.data === 'get_test') {
    if (!db.botConfig.testAccountEnabled || customer.testUsed) {
      await sendTelegramMessage(
        token,
        chatId,
        'شما قبلاً از سهمیه اکانت تست رایگان خود استفاده کرده‌اید.'
      );
    } else {
      customer.testUsed = true;
      writeDb(db);
      const user = provisionBotVpnUser({
        usernamePrefix: `${db.botConfig.configPrefix}TEST_`,
        telegramUsername: username,
        preset: 'anti_censor',
        trafficGb: Number((db.botConfig.testAccountMb / 1024).toFixed(2)),
        durationDays: 1,
        maxDevices: 1,
      });
      const subUrl = buildUserSubscriptionUrl(user, db.settings);
      await sendTelegramMessage(
        token,
        chatId,
        `اکانت تست رایگان شما آماده است:\nحجم: ${db.botConfig.testAccountMb} MB\nمدت: ${db.botConfig.testAccountHours} ساعت\n\nلینک اشتراک:\n${subUrl}`
      );
    }
  } else if (callback?.data === 'wallet_ref') {
    await sendTelegramMessage(
      token,
      chatId,
      `موجودی کیف پول: ${customer.walletToman.toLocaleString()} تومان\nپورسانت دعوت از دوستان: ${db.botConfig.referralPercent}%\nلینک دعوت شما:\nhttps://t.me/${db.botConfig.botUsername.replace('@', '')}?start=ref_${chatId}`
    );
  } else if (callback?.data === 'support') {
    await sendTelegramMessage(
      token,
      chatId,
      `ارتباط مستقیم با پشتیبانی:\n${db.botConfig.supportUsername}`
    );
  }

  return { ok: true };
}
