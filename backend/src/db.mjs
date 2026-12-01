import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function createDatabase(dbFilePath) {
  const dir = path.dirname(dbFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbFilePath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      avatar_id TEXT NOT NULL DEFAULT 'cyan',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS player_data (
      user_id TEXT PRIMARY KEY,
      coins INTEGER NOT NULL DEFAULT 250,
      high_score INTEGER NOT NULL DEFAULT 0,
      current_score INTEGER NOT NULL DEFAULT 0,
      level INTEGER NOT NULL DEFAULT 1,
      xp INTEGER NOT NULL DEFAULT 0,
      hammers INTEGER NOT NULL DEFAULT 2,
      refreshes INTEGER NOT NULL DEFAULT 2,
      daily_streak INTEGER NOT NULL DEFAULT 0,
      last_daily_claim TEXT,
      board_theme TEXT NOT NULL DEFAULT 'sapphire',
      unlocked_themes TEXT NOT NULL DEFAULT '["sapphire"]',
      equipped_nut TEXT NOT NULL DEFAULT 'steel_hex',
      unlocked_nuts TEXT NOT NULL DEFAULT '["steel_hex"]',
      equipped_bolt TEXT NOT NULL DEFAULT 'chrome_bolt',
      unlocked_bolts TEXT NOT NULL DEFAULT '["chrome_bolt"]',
      achievements TEXT NOT NULL DEFAULT '[]',
      games_played INTEGER NOT NULL DEFAULT 0,
      lines_cleared_total INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wallet_transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      reason TEXT NOT NULL,
      balance_after INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_wallet_user_time ON wallet_transactions(user_id, created_at DESC);
  `);

  // Migrate existing local SQLite databases that still contain an email column
  const userCols = db.prepare('PRAGMA table_info(users)').all();
  if (userCols.some((col) => col.name === 'email')) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      BEGIN IMMEDIATE;
      CREATE TABLE users_migrated (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        avatar_id TEXT NOT NULL DEFAULT 'cyan',
        created_at TEXT NOT NULL
      );
      INSERT INTO users_migrated (id, name, username, password_hash, avatar_id, created_at)
      SELECT id, name, username, password_hash, avatar_id, created_at FROM users;
      DROP TABLE users;
      ALTER TABLE users_migrated RENAME TO users;
      COMMIT;
      PRAGMA foreign_keys = ON;
    `);
  }

  return db;
}

export function formatUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    avatarId: row.avatar_id,
    createdAt: row.created_at,
  };
}

export function formatPlayerDataRow(row) {
  if (!row) return null;
  return {
    coins: row.coins,
    highScore: row.high_score,
    currentScore: row.current_score,
    level: row.level,
    xp: row.xp,
    hammers: row.hammers,
    refreshes: row.refreshes,
    dailyStreak: row.daily_streak,
    lastDailyClaimDate: row.last_daily_claim ?? null,
    boardTheme: row.board_theme,
    unlockedThemes: JSON.parse(row.unlocked_themes),
    equippedNut: row.equipped_nut,
    unlockedNuts: JSON.parse(row.unlocked_nuts),
    equippedBolt: row.equipped_bolt,
    unlockedBolts: JSON.parse(row.unlocked_bolts),
    achievements: JSON.parse(row.achievements),
    gamesPlayed: row.games_played,
    linesClearedTotal: row.lines_cleared_total,
    updatedAt: row.updated_at,
  };
}

export function logWalletTransaction(db, userId, amount, reason, balanceAfter) {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO wallet_transactions (id, user_id, amount, reason, balance_after, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(crypto.randomUUID(), userId, amount, reason, balanceAfter, now);
}

export function getRecentWalletTransactions(db, userId, limit = 15) {
  return db
    .prepare(
      `SELECT id, amount, reason, balance_after AS balanceAfter, created_at AS createdAt
       FROM wallet_transactions
       WHERE user_id = ?
       ORDER BY created_at DESC, rowid DESC
       LIMIT ?`,
    )
    .all(userId, limit);
}

