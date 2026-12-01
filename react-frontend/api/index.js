import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// ============================================================================
// Game Catalog & Progression Constants (matches local backend & React frontend)
// ============================================================================
const BOARD_THEMES = [
  { id: 'sapphire', name: 'Midnight Sapphire', cost: 0 },
  { id: 'cosmic', name: 'Cosmic Amethyst', cost: 250 },
  { id: 'emerald', name: 'Emerald Prism', cost: 400 },
  { id: 'solar', name: 'Solar Gold', cost: 600 },
];

const NUT_ITEMS = [
  { id: 'steel_hex', name: 'Steel Hex Nut', cost: 0 },
  { id: 'gold_hex', name: '24K Gold Nut', cost: 180 },
  { id: 'titanium', name: 'Titanium Core', cost: 320 },
  { id: 'plasma_nut', name: 'Amethyst Plasma', cost: 480 },
];

const BOLT_ITEMS = [
  { id: 'chrome_bolt', name: 'Chrome Bolt', cost: 0 },
  { id: 'brass_bolt', name: 'Royal Brass Bolt', cost: 160 },
  { id: 'cyber_bolt', name: 'Cyber Cyan Bolt', cost: 300 },
  { id: 'ruby_bolt', name: 'Ruby Lock Bolt', cost: 450 },
];

const CONSUMABLE_ITEMS = [
  { id: 'hammer', name: 'Hammer Smash', cost: 100 },
  { id: 'refresh_pack', name: 'Queue Refresh ×2', cost: 80 },
  { id: 'single_refresh', name: 'Queue Swap', cost: 40 },
];

const COIN_BUNDLES = [
  { id: 'starter_pouch', name: 'Starter Coin Pouch', coins: 500 },
  { id: 'gem_chest', name: 'Gem Chest Pack', coins: 1200 },
  { id: 'royal_vault', name: 'Royal Block Vault', coins: 3000 },
];

const ACHIEVEMENT_DEFS = [
  { id: 'first_drop', title: 'First Block', rewardCoins: 50 },
  { id: 'line_breaker', title: 'Line Breaker', rewardCoins: 75 },
  { id: 'high_500', title: 'Rising Star', rewardCoins: 100 },
  { id: 'high_2000', title: 'Burst Master', rewardCoins: 250 },
  { id: 'level_3', title: 'Speed Runner', rewardCoins: 150 },
  { id: 'collector', title: 'Custom Gear', rewardCoins: 120 },
];

const DAILY_REWARDS = [
  { day: 1, coins: 100, hammers: 0 },
  { day: 2, coins: 150, hammers: 1 },
  { day: 3, coins: 220, hammers: 0 },
  { day: 4, coins: 250, hammers: 1 },
  { day: 5, coins: 350, hammers: 0 },
  { day: 6, coins: 400, hammers: 2 },
  { day: 7, coins: 750, hammers: 3 },
];

const AVATAR_IDS = ['ruby', 'cyan', 'emerald', 'gold', 'orange', 'amethyst'];

function xpRequiredForLevel(level) {
  return 600 + (level - 1) * 250;
}

// ============================================================================
// Security: Password Hashing (scrypt + salt) & Signed HttpOnly Cookies
// ============================================================================
const SESSION_COOKIE_NAME = 'bb_session';
const VAULT_COOKIE_NAME = 'bb_vault';
const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const VAULT_TTL_SEC = 30 * 24 * 60 * 60;
const USERNAME_RE = /^[a-z0-9_]{2,24}$/;
const PIN_CODE_RE = /^\d{6}$/;

function normalizeUsername(rawName) {
  return String(rawName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);
}

function getSigningSecret() {
  return (
    process.env.AUTH_SECRET ||
    process.env.SESSION_SECRET ||
    crypto
      .createHash('sha256')
      .update(`bb-serverless-secret-v1:${process.env.VERCEL_PROJECT_ID || 'color-block-matching'}`)
      .digest('hex')
  );
}

function signToken(payloadObj) {
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifyToken(tokenStr) {
  if (typeof tokenStr !== 'string' || !tokenStr.includes('.')) return null;
  const dotIdx = tokenStr.indexOf('.');
  const payloadB64 = tokenStr.slice(0, dotIdx);
  const sig = tokenStr.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    return JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string' || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function isHttpsRequest(req) {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') return true;
  return Boolean(req.socket && req.socket.encrypted);
}

function makeCookieHeader(name, value, { maxAgeSeconds, secure }) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function extractSessionUserId(req) {
  const authHeader = req.headers.authorization;
  let rawToken = null;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    rawToken = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req.headers.cookie);
    rawToken = cookies[SESSION_COOKIE_NAME] || null;
  }
  if (!rawToken) return null;

  const claims = verifyToken(rawToken);
  if (!claims || typeof claims.uid !== 'string' || !claims.exp || claims.exp < Date.now()) {
    return null;
  }
  return claims.uid;
}

function readVaultFromRequest(req) {
  const cookies = parseCookies(req.headers.cookie);
  const raw = cookies[VAULT_COOKIE_NAME];
  const parsed = verifyToken(raw);
  if (!parsed || !Array.isArray(parsed.accounts)) return [];
  return parsed.accounts.filter(
    (entry) => entry && entry.user && entry.playerData && typeof entry.passwordHash === 'string',
  );
}

function upsertVaultCookieValue(existingVault, record) {
  const list = [
    record,
    ...existingVault.filter(
      (a) => a.user.id !== record.user.id && a.user.username !== record.user.username,
    ),
  ];

  // Compact entries to stay safely below the 4096-byte browser per-cookie limit
  const trimForCookie = (items, txLimit) =>
    items.map((entry) => ({
      user: entry.user,
      passwordHash: entry.passwordHash,
      playerData: entry.playerData,
      transactions: (entry.transactions || []).slice(0, txLimit),
    }));

  let candidates = trimForCookie(list, 6);
  let encoded = signToken({ v: 1, accounts: candidates });
  if (encoded.length > 3300) {
    candidates = trimForCookie(list, 2);
    encoded = signToken({ v: 1, accounts: candidates });
  }
  while (encoded.length > 3400 && candidates.length > 1) {
    candidates = candidates.slice(0, candidates.length - 1);
    encoded = signToken({ v: 1, accounts: candidates });
  }
  return encoded;
}

// ============================================================================
// Persistent Store Adapter:
// 1) Upstash Redis / Vercel KV REST (when env vars configured)
// 2) Warm memory + /tmp JSON file + Verified Signed Vault Cookie fallback
// ============================================================================
const TMP_STORE_PATH = path.join(os.tmpdir(), 'blockburst-vercel-store.json');

function getMemoryStore() {
  if (!globalThis.__blockBurstVercelStore) {
    let loaded = { byId: {}, usernameToId: {} };
    try {
      if (fs.existsSync(TMP_STORE_PATH)) {
        const raw = JSON.parse(fs.readFileSync(TMP_STORE_PATH, 'utf8'));
        if (raw && raw.byId && raw.usernameToId) {
          loaded = raw;
        }
      }
    } catch {
      // ignore /tmp read failure
    }
    globalThis.__blockBurstVercelStore = loaded;
  }
  return globalThis.__blockBurstVercelStore;
}

function flushMemoryStore(store) {
  try {
    fs.writeFileSync(TMP_STORE_PATH, JSON.stringify(store), 'utf8');
  } catch {
    // ignore /tmp write issues on read-only environments
  }
}

function getKvConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return { url: url.replace(/\/+$/, ''), token };
  return null;
}

async function kvCommand(parts) {
  const kv = getKvConfig();
  if (!kv) return null;
  const res = await fetch(`${kv.url}/${parts.map((p) => encodeURIComponent(String(p))).join('/')}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${kv.token}` },
  });
  if (!res.ok) throw new Error(`KV_ERROR_${res.status}`);
  const data = await res.json();
  return data.result ?? null;
}

async function kvSetJson(key, value) {
  const kv = getKvConfig();
  if (!kv) return;
  const res = await fetch(kv.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${kv.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(['SET', key, JSON.stringify(value)]),
  });
  if (!res.ok) throw new Error(`KV_SET_ERROR_${res.status}`);
}

async function kvGetJson(key) {
  const raw = await kvCommand(['GET', key]);
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function cacheRecordLocally(record) {
  const store = getMemoryStore();
  store.byId[record.user.id] = record;
  store.usernameToId[record.user.username] = record.user.id;
  flushMemoryStore(store);
}

async function getRecordById(userId, vaultAccounts = []) {
  const kv = getKvConfig();
  if (kv) {
    const remote = await kvGetJson(`bb:user:${userId}`);
    if (remote) {
      cacheRecordLocally(remote);
      return remote;
    }
  }
  const store = getMemoryStore();
  if (store.byId[userId]) return store.byId[userId];

  const fromVault = vaultAccounts.find((a) => a.user.id === userId);
  if (fromVault) {
    cacheRecordLocally(fromVault);
    return fromVault;
  }
  return null;
}

async function getRecordByPlayerName(rawPlayerName, vaultAccounts = []) {
  const trimmed = String(rawPlayerName || '').trim();
  const normalized = normalizeUsername(trimmed);
  if (!trimmed || !normalized) return null;

  const kv = getKvConfig();
  if (kv) {
    const uid = await kvCommand(['GET', `bb:username:${normalized}`]);
    if (uid) {
      const remote = await kvGetJson(`bb:user:${uid}`);
      if (remote) {
        cacheRecordLocally(remote);
        return remote;
      }
    }
  }
  const store = getMemoryStore();
  const uid = store.usernameToId[normalized];
  if (uid && store.byId[uid]) return store.byId[uid];

  const byDisplayName = Object.values(store.byId).find(
    (rec) => rec?.user?.name?.toLowerCase() === trimmed.toLowerCase(),
  );
  if (byDisplayName) return byDisplayName;

  const fromVault = vaultAccounts.find(
    (a) =>
      a.user.username === normalized ||
      (typeof a.user.name === 'string' && a.user.name.toLowerCase() === trimmed.toLowerCase()),
  );
  if (fromVault) {
    cacheRecordLocally(fromVault);
    return fromVault;
  }
  return null;
}

async function isUsernameTaken(username, excludeUserId, vaultAccounts = []) {
  const kv = getKvConfig();
  if (kv) {
    const uid = await kvCommand(['GET', `bb:username:${username}`]);
    if (uid && uid !== excludeUserId) return true;
  }
  const store = getMemoryStore();
  const existingUid = store.usernameToId[username];
  if (existingUid && existingUid !== excludeUserId) return true;
  return vaultAccounts.some((a) => a.user.username === username && a.user.id !== excludeUserId);
}

async function saveRecord(record, previousUsername = null) {
  cacheRecordLocally(record);
  const store = getMemoryStore();
  if (previousUsername && previousUsername !== record.user.username) {
    delete store.usernameToId[previousUsername];
    flushMemoryStore(store);
  }

  const kv = getKvConfig();
  if (kv) {
    await Promise.all([
      kvSetJson(`bb:user:${record.user.id}`, record),
      kvCommand(['SET', `bb:username:${record.user.username}`, record.user.id]),
      ...(previousUsername && previousUsername !== record.user.username
        ? [kvCommand(['DEL', `bb:username:${previousUsername}`])]
        : []),
    ]);
  }
}

// ============================================================================
// Domain Helpers
// ============================================================================
function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function evaluateAchievements(playerData) {
  const unlockedMap = new Map((playerData.achievements || []).map((a) => [a.id, a]));
  const newlyUnlocked = [];
  let bonusCoins = 0;
  const now = new Date().toISOString();

  const tryUnlock = (id, condition) => {
    if (!condition || unlockedMap.has(id)) return;
    const def = ACHIEVEMENT_DEFS.find((d) => d.id === id);
    if (!def) return;
    const entry = { id, title: def.title, unlockedAt: now, rewardCoins: def.rewardCoins };
    unlockedMap.set(id, entry);
    newlyUnlocked.push(entry);
    bonusCoins += def.rewardCoins;
  };

  tryUnlock('first_drop', playerData.highScore >= 10 || playerData.currentScore >= 10);
  tryUnlock('line_breaker', playerData.linesClearedTotal >= 1);
  tryUnlock('high_500', playerData.highScore >= 500);
  tryUnlock('high_2000', playerData.highScore >= 2000);
  tryUnlock('level_3', playerData.level >= 3);
  tryUnlock(
    'collector',
    playerData.unlockedThemes.length > 1 ||
      playerData.unlockedNuts.length > 1 ||
      playerData.unlockedBolts.length > 1,
  );

  return {
    achievements: Array.from(unlockedMap.values()),
    newlyUnlocked,
    bonusCoins,
  };
}

function pushTx(record, amount, reason, balanceAfter) {
  const tx = {
    id: crypto.randomUUID(),
    amount,
    reason,
    balanceAfter,
    createdAt: new Date().toISOString(),
  };
  record.transactions = [tx, ...(record.transactions || [])].slice(0, 15);
}

// ============================================================================
// Request Parsing & Response Helpers (Vercel + Raw Node HTTP compatible)
// ============================================================================
async function readJsonBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'object' && req.body !== null && !Buffer.isBuffer(req.body)) {
      return req.body;
    }
    const rawStr = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body || '');
    if (!rawStr.trim()) return {};
    try {
      return JSON.parse(rawStr);
    } catch {
      throw new Error('INVALID_JSON');
    }
  }

  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 64 * 1024) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload, cookies = []) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (cookies.length > 0) {
    res.setHeader('Set-Cookie', cookies);
  }
  res.end(JSON.stringify(payload));
}

function resolvePathname(req) {
  const urlObj = new URL(req.url || '/', 'https://localhost');
  const rewrittenPath = urlObj.searchParams.get('__path');
  if (typeof rewrittenPath === 'string') {
    const clean = rewrittenPath.replace(/^\/+|\/+$/g, '');
    return clean ? `/api/${clean}` : '/api';
  }
  return urlObj.pathname.replace(/\/+$/, '') || '/';
}

// ============================================================================
// Main Serverless Handler
// ============================================================================
export async function handleApiRequest(req, res) {
  const origin = req.headers.origin;
  if (
    typeof origin === 'string' &&
    (origin.startsWith('http://localhost:') ||
      origin.startsWith('http://127.0.0.1:') ||
      origin.startsWith('http://192.168.') ||
      origin.endsWith('.vercel.app'))
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  }

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const pathname = resolvePathname(req);
  const secure = isHttpsRequest(req);
  const vaultAccounts = readVaultFromRequest(req);

  const buildAccountCookies = (record, sessionToken = null) => {
    const out = [];
    if (sessionToken) {
      out.push(
        makeCookieHeader(SESSION_COOKIE_NAME, sessionToken, {
          maxAgeSeconds: Math.floor(SESSION_TTL_MS / 1000),
          secure,
        }),
      );
    }
    const vaultToken = upsertVaultCookieValue(vaultAccounts, record);
    out.push(
      makeCookieHeader(VAULT_COOKIE_NAME, vaultToken, {
        maxAgeSeconds: VAULT_TTL_SEC,
        secure,
      }),
    );
    return out;
  };

  try {
    // ---------- HEALTH ----------
    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, { ok: true, runtime: 'vercel-serverless' });
      return;
    }

    // ---------- AUTH: REGISTER ----------
    if (req.method === 'POST' && pathname === '/api/auth/register') {
      const body = await readJsonBody(req);
      const playerName =
        typeof body.playerName === 'string'
          ? body.playerName.trim()
          : typeof body.username === 'string'
            ? body.username.trim()
            : typeof body.name === 'string'
              ? body.name.trim()
              : '';
      const code =
        typeof body.code === 'string'
          ? body.code.trim()
          : typeof body.password === 'string'
            ? body.password.trim()
            : '';
      const avatarId =
        typeof body.avatarId === 'string' && AVATAR_IDS.includes(body.avatarId)
          ? body.avatarId
          : 'cyan';

      const username = normalizeUsername(playerName);
      if (playerName.length < 2 || playerName.length > 30 || !USERNAME_RE.test(username)) {
        sendJson(res, 400, {
          error: 'Player Name must contain 2–30 letters or numbers.',
        });
        return;
      }
      if (!PIN_CODE_RE.test(code)) {
        sendJson(res, 400, { error: 'Please enter a valid 6-digit numeric code.' });
        return;
      }

      const existing = await getRecordByPlayerName(playerName, vaultAccounts);
      if (existing) {
        sendJson(res, 409, {
          error: 'That Player Name is already taken. Try logging in instead.',
        });
        return;
      }

      const now = new Date().toISOString();
      const userId = crypto.randomUUID();
      const record = {
        user: {
          id: userId,
          name: playerName,
          username,
          avatarId,
          createdAt: now,
        },
        passwordHash: hashPassword(code),
        playerData: {
          coins: 250,
          highScore: 0,
          currentScore: 0,
          level: 1,
          xp: 0,
          hammers: 2,
          refreshes: 2,
          dailyStreak: 0,
          lastDailyClaimDate: null,
          boardTheme: 'sapphire',
          unlockedThemes: ['sapphire'],
          equippedNut: 'steel_hex',
          unlockedNuts: ['steel_hex'],
          equippedBolt: 'chrome_bolt',
          unlockedBolts: ['chrome_bolt'],
          achievements: [],
          gamesPlayed: 0,
          linesClearedTotal: 0,
          updatedAt: now,
        },
        transactions: [],
      };
      pushTx(record, 250, 'Welcome Bonus', 250);
      await saveRecord(record);

      const sessionToken = signToken({
        uid: userId,
        iat: Date.now(),
        exp: Date.now() + SESSION_TTL_MS,
      });

      sendJson(
        res,
        201,
        {
          user: record.user,
          playerData: record.playerData,
          transactions: record.transactions,
          token: sessionToken,
        },
        buildAccountCookies(record, sessionToken),
      );
      return;
    }

    // ---------- AUTH: LOGIN ----------
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const playerName =
        typeof body.playerName === 'string'
          ? body.playerName.trim()
          : typeof body.username === 'string'
            ? body.username.trim()
            : typeof body.name === 'string'
              ? body.name.trim()
              : '';
      const code =
        typeof body.code === 'string'
          ? body.code.trim()
          : typeof body.password === 'string'
            ? body.password.trim()
            : '';

      if (playerName.length < 2 || !PIN_CODE_RE.test(code)) {
        sendJson(res, 400, {
          error: 'Please enter your Player Name and 6-digit code.',
        });
        return;
      }

      const record = await getRecordByPlayerName(playerName, vaultAccounts);
      if (!record || !verifyPassword(code, record.passwordHash)) {
        sendJson(res, 401, { error: 'Invalid Player Name or 6-digit code.' });
        return;
      }

      const sessionToken = signToken({
        uid: record.user.id,
        iat: Date.now(),
        exp: Date.now() + SESSION_TTL_MS,
      });

      sendJson(
        res,
        200,
        {
          user: record.user,
          playerData: record.playerData,
          transactions: record.transactions || [],
          token: sessionToken,
        },
        buildAccountCookies(record, sessionToken),
      );
      return;
    }

    // ---------- AUTH: LOGOUT ----------
    if (req.method === 'POST' && pathname === '/api/auth/logout') {
      sendJson(res, 200, { ok: true }, [
        makeCookieHeader(SESSION_COOKIE_NAME, '', { maxAgeSeconds: 0, secure }),
      ]);
      return;
    }

    // ---------- PROTECTED ROUTES BELOW ----------
    const sessionUserId = extractSessionUserId(req);
    const record = sessionUserId ? await getRecordById(sessionUserId, vaultAccounts) : null;
    if (!record) {
      sendJson(res, 401, { error: 'Authentication required. Please log in.' });
      return;
    }

    // ---------- GET /api/auth/me ----------
    if (req.method === 'GET' && pathname === '/api/auth/me') {
      sendJson(res, 200, {
        user: record.user,
        playerData: record.playerData,
        transactions: record.transactions || [],
      });
      return;
    }

    // ---------- PATCH /api/profile ----------
    if (req.method === 'PATCH' && pathname === '/api/profile') {
      const body = await readJsonBody(req);
      const prevUsername = record.user.username;
      const nextName = typeof body.name === 'string' ? body.name.trim() : record.user.name;
      const nextUsername =
        typeof body.username === 'string'
          ? body.username.trim().toLowerCase()
          : record.user.username;
      const nextAvatar =
        typeof body.avatarId === 'string' && AVATAR_IDS.includes(body.avatarId)
          ? body.avatarId
          : record.user.avatarId;

      if (nextName.length < 2 || nextName.length > 40) {
        sendJson(res, 400, { error: 'Display name must be between 2 and 40 characters.' });
        return;
      }
      if (!USERNAME_RE.test(nextUsername)) {
        sendJson(res, 400, {
          error: 'Username must be 2–24 lowercase letters, numbers, or underscores.',
        });
        return;
      }
      if (await isUsernameTaken(nextUsername, record.user.id, vaultAccounts)) {
        sendJson(res, 409, { error: 'That username is already taken.' });
        return;
      }

      record.user = {
        ...record.user,
        name: nextName,
        username: nextUsername,
        avatarId: nextAvatar,
      };
      await saveRecord(record, prevUsername);
      sendJson(res, 200, { user: record.user }, buildAccountCookies(record));
      return;
    }

    // ---------- POST /api/game/sync ----------
    if (req.method === 'POST' && pathname === '/api/game/sync') {
      const body = await readJsonBody(req);
      const currentScore = Math.max(0, Math.floor(Number(body.currentScore) || 0));
      const xpEarned = Math.max(0, Math.min(20000, Math.floor(Number(body.xpEarned) || 0)));
      const coinsEarned = Math.max(0, Math.min(5000, Math.floor(Number(body.coinsEarned) || 0)));
      const linesClearedDelta = Math.max(
        0,
        Math.min(20, Math.floor(Number(body.linesClearedDelta) || 0)),
      );
      const hammersDelta = Math.max(-1, Math.min(0, Math.floor(Number(body.hammersDelta) || 0)));
      const refreshesDelta = Math.max(-1, Math.min(0, Math.floor(Number(body.refreshesDelta) || 0)));
      const gameEnded = Boolean(body.gameEnded);

      const cur = record.playerData;
      let lvl = cur.level;
      let xp = cur.xp + xpEarned;
      let levelBonusCoins = 0;
      let leveledUp = false;

      while (xp >= xpRequiredForLevel(lvl)) {
        xp -= xpRequiredForLevel(lvl);
        lvl += 1;
        levelBonusCoins += 50;
        leveledUp = true;
      }

      const nextHigh = Math.max(cur.highScore, currentScore);
      const nextLines = cur.linesClearedTotal + linesClearedDelta;
      const nextGames = cur.gamesPlayed + (gameEnded ? 1 : 0);
      const nextHammers = Math.max(0, cur.hammers + hammersDelta);
      const nextRefreshes = Math.max(0, cur.refreshes + refreshesDelta);

      const achResult = evaluateAchievements({
        ...cur,
        highScore: nextHigh,
        currentScore,
        level: lvl,
        xp,
        linesClearedTotal: nextLines,
      });

      const totalCoinsAdded = coinsEarned + levelBonusCoins + achResult.bonusCoins;
      const nextCoins = cur.coins + totalCoinsAdded;
      const now = new Date().toISOString();

      record.playerData = {
        ...cur,
        coins: nextCoins,
        highScore: nextHigh,
        currentScore,
        level: lvl,
        xp,
        hammers: nextHammers,
        refreshes: nextRefreshes,
        achievements: achResult.achievements,
        gamesPlayed: nextGames,
        linesClearedTotal: nextLines,
        updatedAt: now,
      };

      if (coinsEarned > 0) pushTx(record, coinsEarned, 'Line Clear Reward', nextCoins);
      if (levelBonusCoins > 0) pushTx(record, levelBonusCoins, `Level ${lvl} Bonus`, nextCoins);
      for (const ach of achResult.newlyUnlocked) {
        pushTx(record, ach.rewardCoins, `Achievement: ${ach.title}`, nextCoins);
      }

      await saveRecord(record);
      sendJson(
        res,
        200,
        {
          playerData: record.playerData,
          transactions: record.transactions || [],
          newlyUnlockedAchievements: achResult.newlyUnlocked,
          leveledUp,
          newLevel: lvl,
        },
        buildAccountCookies(record),
      );
      return;
    }

    // ---------- POST /api/wallet/daily ----------
    if (req.method === 'POST' && pathname === '/api/wallet/daily') {
      const today = todayIso();
      const cur = record.playerData;
      if (cur.lastDailyClaimDate === today) {
        sendJson(res, 400, { error: 'Daily reward already claimed today.' });
        return;
      }

      const idx = cur.dailyStreak % DAILY_REWARDS.length;
      const reward = DAILY_REWARDS[idx];
      const nextCoins = cur.coins + reward.coins;

      record.playerData = {
        ...cur,
        coins: nextCoins,
        hammers: cur.hammers + reward.hammers,
        dailyStreak: (cur.dailyStreak + 1) % DAILY_REWARDS.length,
        lastDailyClaimDate: today,
        updatedAt: new Date().toISOString(),
      };
      pushTx(record, reward.coins, `Daily Streak Day ${reward.day}`, nextCoins);
      await saveRecord(record);

      sendJson(
        res,
        200,
        { playerData: record.playerData, transactions: record.transactions || [] },
        buildAccountCookies(record),
      );
      return;
    }

    // ---------- POST /api/wallet/topup ----------
    if (req.method === 'POST' && pathname === '/api/wallet/topup') {
      const body = await readJsonBody(req);
      const bundle = COIN_BUNDLES.find((b) => b.id === body.bundleId);
      if (!bundle) {
        sendJson(res, 400, { error: 'Invalid coin bundle.' });
        return;
      }

      const cur = record.playerData;
      const nextCoins = cur.coins + bundle.coins;
      record.playerData = {
        ...cur,
        coins: nextCoins,
        updatedAt: new Date().toISOString(),
      };
      pushTx(record, bundle.coins, `Wallet Top-Up: ${bundle.name}`, nextCoins);
      await saveRecord(record);

      sendJson(
        res,
        200,
        { playerData: record.playerData, transactions: record.transactions || [] },
        buildAccountCookies(record),
      );
      return;
    }

    // ---------- POST /api/shop/purchase ----------
    if (req.method === 'POST' && pathname === '/api/shop/purchase') {
      const body = await readJsonBody(req);
      const category = typeof body.category === 'string' ? body.category : '';
      const itemId = typeof body.itemId === 'string' ? body.itemId : '';

      const catalogMap = {
        consumable: CONSUMABLE_ITEMS,
        theme: BOARD_THEMES,
        nut: NUT_ITEMS,
        bolt: BOLT_ITEMS,
      };
      const items = catalogMap[category];
      const item = items ? items.find((entry) => entry.id === itemId) : null;
      if (!item) {
        sendJson(res, 400, { error: 'Unknown shop item.' });
        return;
      }

      const cur = record.playerData;
      const unlockedThemes = [...cur.unlockedThemes];
      const unlockedNuts = [...cur.unlockedNuts];
      const unlockedBolts = [...cur.unlockedBolts];

      if (category === 'theme' && unlockedThemes.includes(item.id)) {
        sendJson(res, 400, { error: 'Theme already unlocked.' });
        return;
      }
      if (category === 'nut' && unlockedNuts.includes(item.id)) {
        sendJson(res, 400, { error: 'Nut already unlocked.' });
        return;
      }
      if (category === 'bolt' && unlockedBolts.includes(item.id)) {
        sendJson(res, 400, { error: 'Bolt already unlocked.' });
        return;
      }
      if (cur.coins < item.cost) {
        sendJson(res, 400, { error: 'Insufficient coins in your wallet.' });
        return;
      }

      let nextCoins = cur.coins - item.cost;
      let nextHammers = cur.hammers;
      let nextRefreshes = cur.refreshes;
      let nextTheme = cur.boardTheme;
      let nextNut = cur.equippedNut;
      let nextBolt = cur.equippedBolt;

      if (category === 'consumable') {
        if (item.id === 'hammer') nextHammers += 1;
        if (item.id === 'refresh_pack') nextRefreshes += 2;
      } else if (category === 'theme') {
        unlockedThemes.push(item.id);
        nextTheme = item.id;
      } else if (category === 'nut') {
        unlockedNuts.push(item.id);
        nextNut = item.id;
      } else if (category === 'bolt') {
        unlockedBolts.push(item.id);
        nextBolt = item.id;
      }

      const achResult = evaluateAchievements({
        ...cur,
        unlockedThemes,
        unlockedNuts,
        unlockedBolts,
      });
      nextCoins += achResult.bonusCoins;

      record.playerData = {
        ...cur,
        coins: nextCoins,
        hammers: nextHammers,
        refreshes: nextRefreshes,
        boardTheme: nextTheme,
        unlockedThemes,
        equippedNut: nextNut,
        unlockedNuts,
        equippedBolt: nextBolt,
        unlockedBolts,
        achievements: achResult.achievements,
        updatedAt: new Date().toISOString(),
      };

      pushTx(record, -item.cost, `Purchased ${item.name}`, nextCoins);
      for (const ach of achResult.newlyUnlocked) {
        pushTx(record, ach.rewardCoins, `Achievement: ${ach.title}`, nextCoins);
      }

      await saveRecord(record);
      sendJson(
        res,
        200,
        {
          playerData: record.playerData,
          transactions: record.transactions || [],
          newlyUnlockedAchievements: achResult.newlyUnlocked,
        },
        buildAccountCookies(record),
      );
      return;
    }

    // ---------- POST /api/shop/equip ----------
    if (req.method === 'POST' && pathname === '/api/shop/equip') {
      const body = await readJsonBody(req);
      const category = typeof body.category === 'string' ? body.category : '';
      const itemId = typeof body.itemId === 'string' ? body.itemId : '';
      const cur = record.playerData;

      if (category === 'theme') {
        if (!cur.unlockedThemes.includes(itemId)) {
          sendJson(res, 403, { error: 'Unlock this theme before equipping it.' });
          return;
        }
        cur.boardTheme = itemId;
      } else if (category === 'nut') {
        if (!cur.unlockedNuts.includes(itemId)) {
          sendJson(res, 403, { error: 'Unlock this nut before equipping it.' });
          return;
        }
        cur.equippedNut = itemId;
      } else if (category === 'bolt') {
        if (!cur.unlockedBolts.includes(itemId)) {
          sendJson(res, 403, { error: 'Unlock this bolt before equipping it.' });
          return;
        }
        cur.equippedBolt = itemId;
      } else {
        sendJson(res, 400, { error: 'Invalid equipment category.' });
        return;
      }

      cur.updatedAt = new Date().toISOString();
      await saveRecord(record);
      sendJson(res, 200, { playerData: record.playerData }, buildAccountCookies(record));
      return;
    }

    // ---------- POST /api/game/reset ----------
    if (req.method === 'POST' && pathname === '/api/game/reset') {
      record.playerData = {
        ...record.playerData,
        highScore: 0,
        currentScore: 0,
        level: 1,
        xp: 0,
        gamesPlayed: 0,
        linesClearedTotal: 0,
        updatedAt: new Date().toISOString(),
      };
      await saveRecord(record);
      sendJson(res, 200, { playerData: record.playerData }, buildAccountCookies(record));
      return;
    }

    sendJson(res, 404, { error: 'Endpoint not found.' });
  } catch (err) {
    if (err instanceof Error && err.message === 'INVALID_JSON') {
      sendJson(res, 400, { error: 'Invalid JSON request body.' });
      return;
    }
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'Request payload too large.' });
      return;
    }
    console.error('[Vercel API Error]', err);
    sendJson(res, 500, { error: 'Internal server error.' });
  }
}

export default async function handler(req, res) {
  return handleApiRequest(req, res);
}
