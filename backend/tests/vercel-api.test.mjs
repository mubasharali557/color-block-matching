import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { handleApiRequest } from '../../react-frontend/api/index.js';

const tmpStoreFile = path.join(os.tmpdir(), 'blockburst-vercel-store.json');
if (fs.existsSync(tmpStoreFile)) fs.rmSync(tmpStoreFile, { force: true });
delete globalThis.__blockBurstVercelStore;

const server = http.createServer((req, res) => {
  handleApiRequest(req, res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

// Simple persistent cookie jar per simulated browser client
function createBrowserClient() {
  const jar = new Map();

  const applySetCookies = (setCookies) => {
    for (const raw of setCookies) {
      const semi = raw.indexOf(';');
      const pair = semi === -1 ? raw : raw.slice(0, semi);
      const eq = pair.indexOf('=');
      if (eq === -1) continue;
      const k = pair.slice(0, eq).trim();
      const v = pair.slice(eq + 1).trim();
      if (raw.includes('Max-Age=0')) {
        jar.delete(k);
      } else {
        jar.set(k, v);
      }
    }
  };

  return async function call(route, { method = 'GET', body } = {}) {
    const cookieHeader = Array.from(jar.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
    const res = await fetch(`${baseUrl}${route}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    applySetCookies(setCookies);
    const data = await res.json().catch(() => null);
    return { status: res.status, data, jarSize: jar.size };
  };
}

try {
  // 1. Health via Vercel rewrite path query (__path)
  const health = await fetch(`${baseUrl}/api/index?__path=health`).then((r) => r.json());
  assert.equal(health.ok, true);

  // 2. Register user through browser cookie jar using Player Name + 6-digit code
  const browser = createBrowserClient();
  const reg = await browser('/api/index?__path=auth/register', {
    method: 'POST',
    body: {
      playerName: 'Mubashar',
      code: '112233',
      avatarId: 'ruby',
    },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.user.name, 'Mubashar');
  assert.equal(reg.data.user.username, 'mubashar');
  assert.equal(reg.data.user.email, undefined);
  assert.equal(reg.data.playerData.coins, 250);
  assert.ok(reg.data.token);

  // 3. Duplicate player name rejected
  const dup = await browser('/api/auth/register', {
    method: 'POST',
    body: {
      playerName: 'mubashar',
      code: '112233',
      avatarId: 'cyan',
    },
  });
  assert.equal(dup.status, 409);

  // 4. Sync gameplay + topup + shop purchase
  const topup = await browser('/api/wallet/topup', {
    method: 'POST',
    body: { bundleId: 'starter_pouch' },
  });
  assert.equal(topup.status, 200);
  assert.equal(topup.data.playerData.coins, 750);

  const buyNut = await browser('/api/shop/purchase', {
    method: 'POST',
    body: { category: 'nut', itemId: 'gold_hex' },
  });
  assert.equal(buyNut.status, 200);
  assert.equal(buyNut.data.playerData.equippedNut, 'gold_hex');

  const sync = await browser('/api/game/sync', {
    method: 'POST',
    body: { currentScore: 720, xpEarned: 680, coinsEarned: 25, linesClearedDelta: 2, gameEnded: true },
  });
  assert.equal(sync.status, 200);
  assert.equal(sync.data.playerData.highScore, 720);
  assert.equal(sync.data.playerData.level, 2);
  const expectedCoinsAfterSync = sync.data.playerData.coins;

  // 5. Simulate Vercel serverless COLD START (wipe memory + /tmp store!)
  delete globalThis.__blockBurstVercelStore;
  if (fs.existsSync(tmpStoreFile)) fs.rmSync(tmpStoreFile, { force: true });

  // Refresh after cold start must stay logged in AND preserve coins/highScore/equipment!
  const meAfterColdStart = await browser('/api/auth/me');
  assert.equal(meAfterColdStart.status, 200);
  assert.equal(meAfterColdStart.data.user.username, 'mubashar');
  assert.equal(meAfterColdStart.data.user.email, undefined);
  assert.equal(meAfterColdStart.data.playerData.highScore, 720);
  assert.equal(meAfterColdStart.data.playerData.coins, expectedCoinsAfterSync);
  assert.equal(meAfterColdStart.data.playerData.equippedNut, 'gold_hex');

  // 6. Logout clears session cookie, then wrong code rejected, correct code logs back in EVEN after another cold start!
  const logout = await browser('/api/auth/logout', { method: 'POST' });
  assert.equal(logout.status, 200);

  const meLoggedOut = await browser('/api/auth/me');
  assert.equal(meLoggedOut.status, 401);

  delete globalThis.__blockBurstVercelStore;
  if (fs.existsSync(tmpStoreFile)) fs.rmSync(tmpStoreFile, { force: true });

  const badLogin = await browser('/api/auth/login', {
    method: 'POST',
    body: { playerName: 'Mubashar', code: '999999' },
  });
  assert.equal(badLogin.status, 401);

  const goodLogin = await browser('/api/auth/login', {
    method: 'POST',
    body: { playerName: 'Mubashar', code: '112233' },
  });
  assert.equal(goodLogin.status, 200);
  assert.equal(goodLogin.data.playerData.highScore, 720);
  assert.equal(goodLogin.data.playerData.coins, expectedCoinsAfterSync);
  assert.equal(goodLogin.data.playerData.equippedNut, 'gold_hex');

  const meAfterRelogin = await browser('/api/auth/me');
  assert.equal(meAfterRelogin.status, 200);

  console.log('ALL_VERCEL_SERVERLESS_AUTH_AND_COLD_START_TESTS_PASSED');
} finally {
  server.close();
  if (fs.existsSync(tmpStoreFile)) fs.rmSync(tmpStoreFile, { force: true });
}

