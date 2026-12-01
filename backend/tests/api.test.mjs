import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAppServer } from '../src/server.mjs';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bb-backend-test-'));
const dbPath = path.join(tmpDir, 'test.db');

const { server, db } = createAppServer({ dbPath });

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

async function api(route, { method = 'GET', body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  const cookiePair = setCookie ? setCookie.split(';')[0] : null;
  const data = await res.json();
  return { status: res.status, data, cookie: cookiePair };
}

try {
  // 1. Unauthenticated access rejected
  const unauth = await api('/api/auth/me');
  assert.equal(unauth.status, 401);

  // 2. Field validation on register (Player Name + 6-digit numeric code, no email)
  const badName = await api('/api/auth/register', {
    method: 'POST',
    body: { playerName: 'A', code: '123456' },
  });
  assert.equal(badName.status, 400);

  const nonDigitCode = await api('/api/auth/register', {
    method: 'POST',
    body: { playerName: 'Alice', code: 'abcdef' },
  });
  assert.equal(nonDigitCode.status, 400);

  const shortCode = await api('/api/auth/register', {
    method: 'POST',
    body: { playerName: 'Alice', code: '123' },
  });
  assert.equal(shortCode.status, 400);

  // 3. Register User A (Alice) & verify 6-digit code is salted/hashed (never plain-text) and email is absent
  const regA = await api('/api/auth/register', {
    method: 'POST',
    body: { playerName: 'Alice', code: '123456', avatarId: 'ruby' },
  });
  assert.equal(regA.status, 201);
  assert.ok(regA.cookie);
  assert.equal(regA.data.user.name, 'Alice');
  assert.equal(regA.data.user.username, 'alice');
  assert.equal(regA.data.user.email, undefined);
  assert.equal(regA.data.playerData.coins, 250);

  const rawUserRow = db.prepare('SELECT password_hash FROM users WHERE username = ?').get('alice');
  assert.ok(rawUserRow.password_hash.includes(':'));
  assert.equal(rawUserRow.password_hash.includes('123456'), false);

  // Duplicate Player Name rejected
  const dup = await api('/api/auth/register', {
    method: 'POST',
    body: { playerName: 'alice', code: '123456' },
  });
  assert.equal(dup.status, 409);

  // 4. Register User B (Bob) & verify strict account isolation
  const regB = await api('/api/auth/register', {
    method: 'POST',
    body: { playerName: 'Bob', code: '654321', avatarId: 'emerald' },
  });
  assert.equal(regB.status, 201);
  const aliceCookie = regA.cookie;
  const bobCookie = regB.cookie;

  // Alice purchases Gold Nut (180 coins -> 70 left + 120 collector achievement bonus = 190 coins)
  const buyNut = await api('/api/shop/purchase', {
    method: 'POST',
    cookie: aliceCookie,
    body: { category: 'nut', itemId: 'gold_hex' },
  });
  assert.equal(buyNut.status, 200);
  assert.equal(buyNut.data.playerData.equippedNut, 'gold_hex');
  assert.equal(buyNut.data.playerData.coins, 190);

  // Bob cannot equip Alice's unlocked item
  const bobSteal = await api('/api/shop/equip', {
    method: 'POST',
    cookie: bobCookie,
    body: { category: 'nut', itemId: 'gold_hex' },
  });
  assert.equal(bobSteal.status, 403);

  // Bob's profile & balance stay completely untouched
  const bobMe = await api('/api/auth/me', { cookie: bobCookie });
  assert.equal(bobMe.status, 200);
  assert.equal(bobMe.data.user.name, 'Bob');
  assert.equal(bobMe.data.playerData.coins, 250);
  assert.equal(bobMe.data.playerData.equippedNut, 'steel_hex');

  // 5. Daily reward + double claim prevention + wallet topup
  const daily1 = await api('/api/wallet/daily', { method: 'POST', cookie: aliceCookie });
  assert.equal(daily1.status, 200);
  assert.equal(daily1.data.playerData.coins, 290);

  const daily2 = await api('/api/wallet/daily', { method: 'POST', cookie: aliceCookie });
  assert.equal(daily2.status, 409);

  const topup = await api('/api/wallet/topup', {
    method: 'POST',
    cookie: aliceCookie,
    body: { bundleId: 'starter_pouch' },
  });
  assert.equal(topup.status, 200);
  assert.equal(topup.data.playerData.coins, 790);

  // 6. Gameplay sync updates highScore, level, achievements, and persists across logout/login
  const sync = await api('/api/game/sync', {
    method: 'POST',
    cookie: aliceCookie,
    body: { currentScore: 650, xpEarned: 700, coinsEarned: 15, linesClearedDelta: 2, gameEnded: true },
  });
  assert.equal(sync.status, 200);
  assert.equal(sync.data.playerData.highScore, 650);
  assert.equal(sync.data.playerData.level, 2);
  assert.ok(sync.data.playerData.achievements.some((a) => a.id === 'high_500'));

  // 7. Logout invalidates cookie session
  const logout = await api('/api/auth/logout', { method: 'POST', cookie: aliceCookie });
  assert.equal(logout.status, 200);

  const afterLogout = await api('/api/auth/me', { cookie: aliceCookie });
  assert.equal(afterLogout.status, 401);

  // 8. Re-login with Player Name & 6-digit code restores Alice's persisted data
  const badLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { playerName: 'Alice', code: '999999' },
  });
  assert.equal(badLogin.status, 401);

  const loginA = await api('/api/auth/login', {
    method: 'POST',
    body: { playerName: 'Alice', code: '123456' },
  });
  assert.equal(loginA.status, 200);
  assert.equal(loginA.data.playerData.highScore, 650);
  assert.equal(loginA.data.playerData.equippedNut, 'gold_hex');
  assert.ok(loginA.data.transactions.length >= 4);

  // 9. Single inline queue refresh purchase deducts 40 coins atomically without adding stored charges
  const loginCookie = loginA.cookie;
  const coinsBeforeSwap = loginA.data.playerData.coins;
  const refreshesBeforeSwap = loginA.data.playerData.refreshes;
  const singleSwap = await api('/api/shop/purchase', {
    method: 'POST',
    cookie: loginCookie,
    body: { category: 'consumable', itemId: 'single_refresh' },
  });
  assert.equal(singleSwap.status, 200);
  assert.equal(singleSwap.data.playerData.coins, coinsBeforeSwap - 40);
  assert.equal(singleSwap.data.playerData.refreshes, refreshesBeforeSwap);

  console.log('ALL_BACKEND_AUTH_AND_WALLET_TESTS_PASSED');
} finally {
  server.close();
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
