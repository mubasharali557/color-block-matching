import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildClearCookie,
  buildSessionCookie,
  createSession,
  deleteSession,
  extractAuthToken,
  getSessionUser,
  hashPassword,
  verifyPassword,
} from './auth.mjs';
import {
  createDatabase,
  formatPlayerDataRow,
  formatUserRow,
  getRecentWalletTransactions,
  logWalletTransaction,
} from './db.mjs';
import {
  ACHIEVEMENT_DEFS,
  AVATAR_IDS,
  BOARD_THEMES,
  BOLT_ITEMS,
  COIN_BUNDLES,
  CONSUMABLE_ITEMS,
  DAILY_REWARDS,
  NUT_ITEMS,
  xpRequiredForLevel,
} from './gameCatalog.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_PATH = path.resolve(__dirname, '../data/blockburst.db');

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

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

async function readJsonBody(req) {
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

function findUserByPlayerInput(db, rawPlayerName) {
  const trimmed = String(rawPlayerName || '').trim();
  const normalized = normalizeUsername(trimmed);
  if (!trimmed || !normalized) return null;
  return db
    .prepare('SELECT * FROM users WHERE username = ? OR LOWER(name) = LOWER(?) LIMIT 1')
    .get(normalized, trimmed);
}

function evaluateAchievements(playerData) {
  const unlockedMap = new Map(
    (playerData.achievements || []).map((a) => [a.id, a]),
  );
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

export function createAppServer({ dbPath = DEFAULT_DB_PATH } = {}) {
  const db = createDatabase(dbPath);

  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (
      typeof origin === 'string' &&
      (origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:') ||
        origin.startsWith('http://192.168.'))
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const urlObj = new URL(req.url || '/', 'http://localhost');
    const pathname = urlObj.pathname;

    try {
      if (req.method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, { ok: true });
        return;
      }

      const rawToken = extractAuthToken(req);
      const sessionUserRow = rawToken ? getSessionUser(db, rawToken) : null;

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

        const existingPlayer = findUserByPlayerInput(db, playerName);
        if (existingPlayer) {
          sendJson(res, 409, {
            error: 'That Player Name is already taken. Try logging in instead.',
          });
          return;
        }

        const userId = crypto.randomUUID();
        const passwordHash = hashPassword(code);
        const now = new Date().toISOString();

        db.exec('BEGIN IMMEDIATE;');
        try {
          db.prepare(
            `INSERT INTO users (id, name, username, password_hash, avatar_id, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
          ).run(userId, playerName, username, passwordHash, avatarId, now);

          db.prepare(
            `INSERT INTO player_data (user_id, coins, updated_at)
             VALUES (?, 250, ?)`,
          ).run(userId, now);

          logWalletTransaction(db, userId, 250, 'Welcome Bonus', 250);
          db.exec('COMMIT;');
        } catch (err) {
          db.exec('ROLLBACK;');
          throw err;
        }

        const { rawToken: sessionToken } = createSession(db, userId);
        const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
        const dataRow = db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId);
        const transactions = getRecentWalletTransactions(db, userId);

        sendJson(
          res,
          201,
          {
            user: formatUserRow(userRow),
            playerData: formatPlayerDataRow(dataRow),
            transactions,
            token: sessionToken,
          },
          { 'Set-Cookie': buildSessionCookie(sessionToken) },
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

        const userRow = findUserByPlayerInput(db, playerName);
        if (!userRow || !verifyPassword(code, userRow.password_hash)) {
          sendJson(res, 401, { error: 'Invalid Player Name or 6-digit code.' });
          return;
        }

        const { rawToken: sessionToken } = createSession(db, userRow.id);
        const dataRow = db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userRow.id);
        const transactions = getRecentWalletTransactions(db, userRow.id);

        sendJson(
          res,
          200,
          {
            user: formatUserRow(userRow),
            playerData: formatPlayerDataRow(dataRow),
            transactions,
            token: sessionToken,
          },
          { 'Set-Cookie': buildSessionCookie(sessionToken) },
        );
        return;
      }

      // ---------- AUTH: LOGOUT ----------
      if (req.method === 'POST' && pathname === '/api/auth/logout') {
        if (rawToken) deleteSession(db, rawToken);
        sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildClearCookie() });
        return;
      }

      // ---------- PROTECTED ROUTES BELOW ----------
      if (!sessionUserRow) {
        sendJson(res, 401, { error: 'Authentication required. Please log in.' });
        return;
      }

      const userId = sessionUserRow.id;

      // ---------- GET /api/auth/me ----------
      if (req.method === 'GET' && pathname === '/api/auth/me') {
        const dataRow = db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId);
        const transactions = getRecentWalletTransactions(db, userId);
        sendJson(res, 200, {
          user: formatUserRow(sessionUserRow),
          playerData: formatPlayerDataRow(dataRow),
          transactions,
        });
        return;
      }

      // ---------- PATCH /api/profile ----------
      if (req.method === 'PATCH' && pathname === '/api/profile') {
        const body = await readJsonBody(req);
        const nextName =
          typeof body.name === 'string' ? body.name.trim() : sessionUserRow.name;
        const nextUsername =
          typeof body.username === 'string'
            ? body.username.trim().toLowerCase()
            : sessionUserRow.username;
        const nextAvatar =
          typeof body.avatarId === 'string' && AVATAR_IDS.includes(body.avatarId)
            ? body.avatarId
            : sessionUserRow.avatar_id;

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

        const taken = db
          .prepare('SELECT id FROM users WHERE username = ? AND id != ?')
          .get(nextUsername, userId);
        if (taken) {
          sendJson(res, 409, { error: 'That username is already taken.' });
          return;
        }

        db.prepare(
          `UPDATE users SET name = ?, username = ?, avatar_id = ? WHERE id = ?`,
        ).run(nextName, nextUsername, nextAvatar, userId);

        const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
        sendJson(res, 200, { user: formatUserRow(updatedUser) });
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
        const refreshesDelta = Math.max(
          -1,
          Math.min(0, Math.floor(Number(body.refreshesDelta) || 0)),
        );
        const gameEnded = Boolean(body.gameEnded);

        db.exec('BEGIN IMMEDIATE;');
        try {
          const row = db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId);
          const cur = formatPlayerDataRow(row);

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

          const candidateData = {
            ...cur,
            highScore: nextHigh,
            currentScore,
            level: lvl,
            xp,
            linesClearedTotal: nextLines,
          };
          const achResult = evaluateAchievements(candidateData);
          const totalCoinsAdded = coinsEarned + levelBonusCoins + achResult.bonusCoins;
          const nextCoins = cur.coins + totalCoinsAdded;
          const now = new Date().toISOString();

          db.prepare(
            `UPDATE player_data
             SET coins = ?, high_score = ?, current_score = ?, level = ?, xp = ?,
                 hammers = ?, refreshes = ?, achievements = ?, games_played = ?,
                 lines_cleared_total = ?, updated_at = ?
             WHERE user_id = ?`,
          ).run(
            nextCoins,
            nextHigh,
            currentScore,
            lvl,
            xp,
            nextHammers,
            nextRefreshes,
            JSON.stringify(achResult.achievements),
            nextGames,
            nextLines,
            now,
            userId,
          );

          if (coinsEarned > 0) {
            logWalletTransaction(
              db,
              userId,
              coinsEarned,
              linesClearedDelta > 0 ? `Line Clear ×${linesClearedDelta}` : 'Gameplay Reward',
              cur.coins + coinsEarned,
            );
          }
          if (levelBonusCoins > 0) {
            logWalletTransaction(
              db,
              userId,
              levelBonusCoins,
              `Level ${lvl} Reached`,
              cur.coins + coinsEarned + levelBonusCoins,
            );
          }
          if (achResult.bonusCoins > 0) {
            logWalletTransaction(
              db,
              userId,
              achResult.bonusCoins,
              `Achievement: ${achResult.newlyUnlocked[0]?.title || 'Unlocked'}`,
              nextCoins,
            );
          }

          db.exec('COMMIT;');

          const updated = formatPlayerDataRow(
            db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId),
          );
          const transactions = getRecentWalletTransactions(db, userId);

          sendJson(res, 200, {
            playerData: updated,
            transactions,
            newlyUnlockedAchievements: achResult.newlyUnlocked,
            leveledUp,
            newLevel: lvl,
          });
        } catch (err) {
          db.exec('ROLLBACK;');
          throw err;
        }
        return;
      }

      // ---------- POST /api/wallet/daily ----------
      if (req.method === 'POST' && pathname === '/api/wallet/daily') {
        const today = todayIso();
        db.exec('BEGIN IMMEDIATE;');
        try {
          const cur = formatPlayerDataRow(
            db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId),
          );
          if (cur.lastDailyClaimDate === today) {
            db.exec('ROLLBACK;');
            sendJson(res, 409, { error: 'Daily reward already claimed today.' });
            return;
          }

          const idx = cur.dailyStreak % DAILY_REWARDS.length;
          const reward = DAILY_REWARDS[idx];
          const nextCoins = cur.coins + reward.coins;
          const nextHammers = cur.hammers + reward.hammers;
          const nextStreak = (cur.dailyStreak + 1) % DAILY_REWARDS.length;
          const now = new Date().toISOString();

          db.prepare(
            `UPDATE player_data
             SET coins = ?, hammers = ?, daily_streak = ?, last_daily_claim = ?, updated_at = ?
             WHERE user_id = ?`,
          ).run(nextCoins, nextHammers, nextStreak, today, now, userId);

          logWalletTransaction(
            db,
            userId,
            reward.coins,
            `Daily Reward (Day ${reward.day})`,
            nextCoins,
          );
          db.exec('COMMIT;');

          const updated = formatPlayerDataRow(
            db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId),
          );
          sendJson(res, 200, {
            playerData: updated,
            transactions: getRecentWalletTransactions(db, userId),
            reward,
          });
        } catch (err) {
          db.exec('ROLLBACK;');
          throw err;
        }
        return;
      }

      // ---------- POST /api/wallet/topup ----------
      if (req.method === 'POST' && pathname === '/api/wallet/topup') {
        const body = await readJsonBody(req);
        const bundle = COIN_BUNDLES.find((b) => b.id === body.bundleId);
        if (!bundle) {
          sendJson(res, 400, { error: 'Invalid coin bundle selected.' });
          return;
        }

        db.exec('BEGIN IMMEDIATE;');
        try {
          const cur = formatPlayerDataRow(
            db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId),
          );
          const nextCoins = cur.coins + bundle.coins;
          const now = new Date().toISOString();

          db.prepare(`UPDATE player_data SET coins = ?, updated_at = ? WHERE user_id = ?`).run(
            nextCoins,
            now,
            userId,
          );
          logWalletTransaction(db, userId, bundle.coins, `Purchased ${bundle.name}`, nextCoins);
          db.exec('COMMIT;');

          const updated = formatPlayerDataRow(
            db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId),
          );
          sendJson(res, 200, {
            playerData: updated,
            transactions: getRecentWalletTransactions(db, userId),
          });
        } catch (err) {
          db.exec('ROLLBACK;');
          throw err;
        }
        return;
      }

      // ---------- POST /api/shop/purchase ----------
      if (req.method === 'POST' && pathname === '/api/shop/purchase') {
        const body = await readJsonBody(req);
        const category = typeof body.category === 'string' ? body.category : '';
        const itemId = typeof body.itemId === 'string' ? body.itemId : '';

        let item = null;
        if (category === 'consumable') item = CONSUMABLE_ITEMS.find((x) => x.id === itemId);
        else if (category === 'theme') item = BOARD_THEMES.find((x) => x.id === itemId);
        else if (category === 'nut') item = NUT_ITEMS.find((x) => x.id === itemId);
        else if (category === 'bolt') item = BOLT_ITEMS.find((x) => x.id === itemId);

        if (!item) {
          sendJson(res, 400, { error: 'Unknown shop item.' });
          return;
        }

        db.exec('BEGIN IMMEDIATE;');
        try {
          const cur = formatPlayerDataRow(
            db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId),
          );

          if (category === 'theme' && cur.unlockedThemes.includes(item.id)) {
            db.exec('ROLLBACK;');
            sendJson(res, 409, { error: 'Theme already unlocked.' });
            return;
          }
          if (category === 'nut' && cur.unlockedNuts.includes(item.id)) {
            db.exec('ROLLBACK;');
            sendJson(res, 409, { error: 'Nut already unlocked.' });
            return;
          }
          if (category === 'bolt' && cur.unlockedBolts.includes(item.id)) {
            db.exec('ROLLBACK;');
            sendJson(res, 409, { error: 'Bolt already unlocked.' });
            return;
          }

          if (cur.coins < item.cost) {
            db.exec('ROLLBACK;');
            sendJson(res, 400, { error: 'Not enough coins in your wallet.' });
            return;
          }

          let nextCoins = cur.coins - item.cost;
          let nextHammers = cur.hammers;
          let nextRefreshes = cur.refreshes;
          let nextThemes = [...cur.unlockedThemes];
          let nextNuts = [...cur.unlockedNuts];
          let nextBolts = [...cur.unlockedBolts];
          let activeTheme = cur.boardTheme;
          let activeNut = cur.equippedNut;
          let activeBolt = cur.equippedBolt;

          if (category === 'consumable') {
            if (item.id === 'hammer') nextHammers += 1;
            if (item.id === 'refresh_pack') nextRefreshes += 2;
            // 'single_refresh' deducts 40 coins immediately for an active board queue swap without adding stored charges.
          } else if (category === 'theme') {
            nextThemes.push(item.id);
            activeTheme = item.id;
          } else if (category === 'nut') {
            nextNuts.push(item.id);
            activeNut = item.id;
          } else if (category === 'bolt') {
            nextBolts.push(item.id);
            activeBolt = item.id;
          }

          const achResult = evaluateAchievements({
            ...cur,
            unlockedThemes: nextThemes,
            unlockedNuts: nextNuts,
            unlockedBolts: nextBolts,
          });
          nextCoins += achResult.bonusCoins;
          const now = new Date().toISOString();

          db.prepare(
            `UPDATE player_data
             SET coins = ?, hammers = ?, refreshes = ?,
                 board_theme = ?, unlocked_themes = ?,
                 equipped_nut = ?, unlocked_nuts = ?,
                 equipped_bolt = ?, unlocked_bolts = ?,
                 achievements = ?, updated_at = ?
             WHERE user_id = ?`,
          ).run(
            nextCoins,
            nextHammers,
            nextRefreshes,
            activeTheme,
            JSON.stringify(nextThemes),
            activeNut,
            JSON.stringify(nextNuts),
            activeBolt,
            JSON.stringify(nextBolts),
            JSON.stringify(achResult.achievements),
            now,
            userId,
          );

          if (item.cost > 0) {
            logWalletTransaction(
              db,
              userId,
              -item.cost,
              `Bought ${item.name}`,
              cur.coins - item.cost,
            );
          }
          if (achResult.bonusCoins > 0) {
            logWalletTransaction(
              db,
              userId,
              achResult.bonusCoins,
              `Achievement: ${achResult.newlyUnlocked[0]?.title || 'Collector'}`,
              nextCoins,
            );
          }

          db.exec('COMMIT;');

          const updated = formatPlayerDataRow(
            db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId),
          );
          sendJson(res, 200, {
            playerData: updated,
            transactions: getRecentWalletTransactions(db, userId),
            newlyUnlockedAchievements: achResult.newlyUnlocked,
          });
        } catch (err) {
          db.exec('ROLLBACK;');
          throw err;
        }
        return;
      }

      // ---------- POST /api/shop/equip ----------
      if (req.method === 'POST' && pathname === '/api/shop/equip') {
        const body = await readJsonBody(req);
        const category = typeof body.category === 'string' ? body.category : '';
        const itemId = typeof body.itemId === 'string' ? body.itemId : '';

        const cur = formatPlayerDataRow(
          db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId),
        );

        let column = null;
        if (category === 'theme' && cur.unlockedThemes.includes(itemId)) column = 'board_theme';
        else if (category === 'nut' && cur.unlockedNuts.includes(itemId)) column = 'equipped_nut';
        else if (category === 'bolt' && cur.unlockedBolts.includes(itemId)) column = 'equipped_bolt';

        if (!column) {
          sendJson(res, 403, { error: 'Item is locked or invalid.' });
          return;
        }

        const now = new Date().toISOString();
        db.prepare(`UPDATE player_data SET ${column} = ?, updated_at = ? WHERE user_id = ?`).run(
          itemId,
          now,
          userId,
        );

        const updated = formatPlayerDataRow(
          db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId),
        );
        sendJson(res, 200, { playerData: updated });
        return;
      }

      // ---------- POST /api/game/reset ----------
      if (req.method === 'POST' && pathname === '/api/game/reset') {
        const now = new Date().toISOString();
        db.prepare(
          `UPDATE player_data
           SET high_score = 0, current_score = 0, level = 1, xp = 0,
               games_played = 0, lines_cleared_total = 0, updated_at = ?
           WHERE user_id = ?`,
        ).run(now, userId);

        const updated = formatPlayerDataRow(
          db.prepare('SELECT * FROM player_data WHERE user_id = ?').get(userId),
        );
        sendJson(res, 200, { playerData: updated });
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
      console.error('[Backend Error]', err);
      sendJson(res, 500, { error: 'Internal server error.' });
    }
  });

  return { server, db };
}

const isEntry =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntry) {
  const port = Number(process.env.PORT) || 4000;
  const { server } = createAppServer();
  server.listen(port, '0.0.0.0', () => {
    console.log(`Block Burst backend listening on http://localhost:${port}`);
  });
}
