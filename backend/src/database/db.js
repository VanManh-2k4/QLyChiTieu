import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { config } from '../config/index.js';
import { normalizeNameKey } from '../utils/nameNormalizer.js';

let dbInstance = null;

export function getDb() {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return dbInstance;
}

export function initDb() {
  const dir = path.dirname(config.dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  dbInstance = new Database(config.dbPath);
  dbInstance.pragma('journal_mode = WAL');
  dbInstance.pragma('busy_timeout = 5000');
  dbInstance.pragma('foreign_keys = ON');

  dbInstance.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user' CHECK(role IN ('user','admin')),
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      isDeleted INTEGER DEFAULT 0,
      twoFactorEnabled INTEGER DEFAULT 0,
      twoFactorSecretEnc TEXT,
      twoFactorTempSecretEnc TEXT,
      twoFactorTempExpiresAt DATETIME
    );

    CREATE TABLE IF NOT EXISTS wallets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      name TEXT NOT NULL,
      type TEXT DEFAULT 'cash',
      balance INTEGER DEFAULT 0,
      initialBalance INTEGER DEFAULT 0,
      description TEXT,
      color TEXT DEFAULT 'indigo',
      icon TEXT DEFAULT 'wallet',
      status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive')),
      isDeleted INTEGER DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS wallet_transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      fromWalletId INTEGER NOT NULL,
      toWalletId INTEGER NOT NULL,
      amount INTEGER NOT NULL CHECK(amount > 0),
      note TEXT,
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      idempotencyKey TEXT,
      isReverted INTEGER DEFAULT 0,
      revertedAt DATETIME,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id),
      FOREIGN KEY (fromWalletId) REFERENCES wallets(id),
      FOREIGN KEY (toWalletId) REFERENCES wallets(id)
    );

    CREATE INDEX IF NOT EXISTS idx_wallet_transfers_user_date ON wallet_transfers(userId, date);
    CREATE INDEX IF NOT EXISTS idx_wallet_transfers_from ON wallet_transfers(fromWalletId);
    CREATE INDEX IF NOT EXISTS idx_wallet_transfers_to ON wallet_transfers(toWalletId);

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income','expense')),
      FOREIGN KEY (userId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      walletId INTEGER NOT NULL,
      categoryId INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income','expense')),
      amount REAL NOT NULL CHECK(amount > 0),
      note TEXT,
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      idempotencyKey TEXT,
      FOREIGN KEY (userId) REFERENCES users(id),
      FOREIGN KEY (walletId) REFERENCES wallets(id),
      FOREIGN KEY (categoryId) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      categoryId INTEGER NOT NULL,
      walletId INTEGER NOT NULL,
      amount REAL NOT NULL,
      month INTEGER NOT NULL CHECK(month >= 1 AND month <= 12),
      year INTEGER NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id),
      FOREIGN KEY (categoryId) REFERENCES categories(id),
      FOREIGN KEY (walletId) REFERENCES wallets(id),
      UNIQUE(userId, categoryId, month, year)
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      tokenHash TEXT NOT NULL,
      expiresAt DATETIME NOT NULL,
      usedAt DATETIME,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(userId);
    CREATE INDEX IF NOT EXISTS idx_password_resets_token ON password_resets(tokenHash);

    CREATE TABLE IF NOT EXISTS user_backup_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      codeHash TEXT NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      usedAt DATETIME,
      FOREIGN KEY (userId) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_backup_codes_user ON user_backup_codes(userId);

    CREATE TABLE IF NOT EXISTS savings_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      walletId INTEGER,
      name TEXT NOT NULL,
      balance INTEGER DEFAULT 0 CHECK(balance >= 0),
      idempotencyKey TEXT,
      isDeleted INTEGER DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id),
      FOREIGN KEY (walletId) REFERENCES wallets(id)
    );

    CREATE INDEX IF NOT EXISTS idx_savings_user ON savings_accounts(userId);

    CREATE TABLE IF NOT EXISTS savings_transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      walletId INTEGER NOT NULL,
      savingsId INTEGER NOT NULL,
      direction TEXT NOT NULL CHECK(direction IN ('deposit','withdraw')),
      amount REAL NOT NULL CHECK(amount > 0),
      note TEXT,
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      idempotencyKey TEXT,
      FOREIGN KEY (userId) REFERENCES users(id),
      FOREIGN KEY (walletId) REFERENCES wallets(id),
      FOREIGN KEY (savingsId) REFERENCES savings_accounts(id)
    );

    CREATE INDEX IF NOT EXISTS idx_savings_transfers_user_date ON savings_transfers(userId, date);

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      actionType TEXT NOT NULL,
      entityType TEXT NOT NULL,
      entityId INTEGER,
      title TEXT NOT NULL,
      details TEXT,
      amount REAL,
      occurredAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_activity_logs_user_date ON activity_logs(userId, occurredAt);

    CREATE TABLE IF NOT EXISTS monthly_rollovers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      rolledAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(userId, year, month),
      FOREIGN KEY (userId) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_monthly_rollovers_user ON monthly_rollovers(userId);

    CREATE TABLE IF NOT EXISTS saving_goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      walletId INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      targetAmount REAL NOT NULL CHECK(targetAmount > 0),
      currentAmount REAL DEFAULT 0 CHECK(currentAmount >= 0),
      targetDate DATETIME NOT NULL,
      status TEXT DEFAULT 'active' CHECK(status IN ('active','completed','overdue')),
      isDeleted INTEGER DEFAULT 0,
      idempotencyKey TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id),
      FOREIGN KEY (walletId) REFERENCES wallets(id)
    );

    CREATE INDEX IF NOT EXISTS idx_saving_goals_user ON saving_goals(userId);
    CREATE INDEX IF NOT EXISTS idx_saving_goals_status ON saving_goals(status);

    CREATE TABLE IF NOT EXISTS saving_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      goalId INTEGER NOT NULL,
      userId INTEGER NOT NULL,
      walletId INTEGER NOT NULL,
      amount REAL NOT NULL CHECK(amount > 0),
      type TEXT NOT NULL CHECK(type IN ('deposit','withdraw')),
      note TEXT,
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      idempotencyKey TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (goalId) REFERENCES saving_goals(id),
      FOREIGN KEY (userId) REFERENCES users(id),
      FOREIGN KEY (walletId) REFERENCES wallets(id)
    );

    CREATE INDEX IF NOT EXISTS idx_saving_transactions_goal ON saving_transactions(goalId);
    CREATE INDEX IF NOT EXISTS idx_saving_transactions_user_date ON saving_transactions(userId, date);

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('budget_warning', 'budget_exceeded', 'savings_progress', 'savings_completed')),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      isRead INTEGER DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(userId);
    CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(isRead);
    CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(createdAt);

    CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON transactions(userId, date);
    CREATE INDEX IF NOT EXISTS idx_transactions_user_type ON transactions(userId, type);
    CREATE INDEX IF NOT EXISTS idx_wallets_user ON wallets(userId);
  `);

  migrate(dbInstance);
  seedIfNeeded(dbInstance);
  return dbInstance;
}

function migrate(db) {
  db.exec(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_nocase ON users(email COLLATE NOCASE);`
  );

  const userCols = db.prepare(`PRAGMA table_info(users)`).all();
  const hasCol = (name) => userCols.some((c) => c.name === name);

  if (!hasCol('twoFactorEnabled')) {
    db.exec(`ALTER TABLE users ADD COLUMN twoFactorEnabled INTEGER DEFAULT 0;`);
  }
  if (!hasCol('twoFactorSecretEnc')) {
    db.exec(`ALTER TABLE users ADD COLUMN twoFactorSecretEnc TEXT;`);
  }
  if (!hasCol('twoFactorTempSecretEnc')) {
    db.exec(`ALTER TABLE users ADD COLUMN twoFactorTempSecretEnc TEXT;`);
  }
  if (!hasCol('twoFactorTempExpiresAt')) {
    db.exec(`ALTER TABLE users ADD COLUMN twoFactorTempExpiresAt DATETIME;`);
  }
  if (!hasCol('avatar')) {
    db.exec(`ALTER TABLE users ADD COLUMN avatar TEXT;`);
  }
  if (!hasCol('updatedAt')) {
    db.exec(`ALTER TABLE users ADD COLUMN updatedAt DATETIME;`);
    db.exec(`UPDATE users SET updatedAt = createdAt WHERE updatedAt IS NULL;`);
  }

  const categoryCols = db.prepare(`PRAGMA table_info(categories)`).all();
  const hasCategoryUserId = categoryCols.some((c) => c.name === 'userId');
  if (!hasCategoryUserId) {
    db.exec(`ALTER TABLE categories ADD COLUMN userId INTEGER;`);
    db.exec(`
      UPDATE categories
      SET userId = (
        SELECT id FROM users WHERE isDeleted = 0 ORDER BY id ASC LIMIT 1
      )
      WHERE userId IS NULL
    `);
  }

  const budgetCols = db.prepare(`PRAGMA table_info(budgets)`).all();
  const hasBudgetWalletCol = budgetCols.some((c) => c.name === 'walletId');
  if (!hasBudgetWalletCol) {
    db.exec(`ALTER TABLE budgets ADD COLUMN walletId INTEGER;`);
    db.exec(`
      UPDATE budgets
      SET walletId = (
        SELECT w.id
        FROM wallets w
        WHERE w.userId = budgets.userId AND w.isDeleted = 0
        ORDER BY w.id ASC
        LIMIT 1
      )
      WHERE walletId IS NULL
    `);
  }

  const walletCols = db.prepare(`PRAGMA table_info(wallets)`).all();
  const hasWalletCol = (name) => walletCols.some((c) => c.name === name);
  if (!hasWalletCol('type')) {
    db.exec(`ALTER TABLE wallets ADD COLUMN type TEXT DEFAULT 'cash';`);
    db.exec(`UPDATE wallets SET type = 'cash' WHERE type IS NULL;`);
  }
  if (!hasWalletCol('initialBalance')) {
    db.exec(`ALTER TABLE wallets ADD COLUMN initialBalance INTEGER DEFAULT 0;`);
    db.exec(`UPDATE wallets SET initialBalance = 0 WHERE initialBalance IS NULL;`);
  }
  if (!hasWalletCol('description')) {
    db.exec(`ALTER TABLE wallets ADD COLUMN description TEXT;`);
  }
  if (!hasWalletCol('color')) {
    db.exec(`ALTER TABLE wallets ADD COLUMN color TEXT DEFAULT 'indigo';`);
    db.exec(`UPDATE wallets SET color = 'indigo' WHERE color IS NULL;`);
  }
  if (!hasWalletCol('icon')) {
    db.exec(`ALTER TABLE wallets ADD COLUMN icon TEXT DEFAULT 'wallet';`);
    db.exec(`UPDATE wallets SET icon = 'wallet' WHERE icon IS NULL;`);
  }
  if (!hasWalletCol('createdAt')) {
    db.exec(`ALTER TABLE wallets ADD COLUMN createdAt DATETIME;`);
    db.exec(`UPDATE wallets SET createdAt = CURRENT_TIMESTAMP WHERE createdAt IS NULL;`);
  }
  if (!hasWalletCol('updatedAt')) {
    db.exec(`ALTER TABLE wallets ADD COLUMN updatedAt DATETIME;`);
    db.exec(`UPDATE wallets SET updatedAt = COALESCE(createdAt, CURRENT_TIMESTAMP) WHERE updatedAt IS NULL;`);
  }
  if (!hasWalletCol('status')) {
    db.exec(`ALTER TABLE wallets ADD COLUMN status TEXT DEFAULT 'active';`);
    db.exec(`UPDATE wallets SET status = 'active' WHERE status IS NULL OR status = '';`);
  }

  const txCols = db.prepare(`PRAGMA table_info(transactions)`).all();
  const hasTxCol = (name) => txCols.some((c) => c.name === name);
  if (!hasTxCol('idempotencyKey')) {
    db.exec(`ALTER TABLE transactions ADD COLUMN idempotencyKey TEXT;`);
  }

  const wtCols = db.prepare(`PRAGMA table_info(wallet_transfers)`).all();
  const hasWtCol = (name) => wtCols.some((c) => c.name === name);
  if (!hasWtCol('idempotencyKey')) {
    db.exec(`ALTER TABLE wallet_transfers ADD COLUMN idempotencyKey TEXT;`);
  }
  if (!hasWtCol('isReverted')) {
    db.exec(`ALTER TABLE wallet_transfers ADD COLUMN isReverted INTEGER DEFAULT 0;`);
    db.exec(`UPDATE wallet_transfers SET isReverted = 0 WHERE isReverted IS NULL;`);
  }
  if (!hasWtCol('revertedAt')) {
    db.exec(`ALTER TABLE wallet_transfers ADD COLUMN revertedAt DATETIME;`);
  }
  if (!hasWtCol('createdAt')) {
    db.exec(`ALTER TABLE wallet_transfers ADD COLUMN createdAt DATETIME;`);
    db.exec(`UPDATE wallet_transfers SET createdAt = COALESCE(date, CURRENT_TIMESTAMP) WHERE createdAt IS NULL;`);
  }
  if (!hasWtCol('updatedAt')) {
    db.exec(`ALTER TABLE wallet_transfers ADD COLUMN updatedAt DATETIME;`);
    db.exec(`UPDATE wallet_transfers SET updatedAt = COALESCE(createdAt, CURRENT_TIMESTAMP) WHERE updatedAt IS NULL;`);
  }

  const saCols = db.prepare(`PRAGMA table_info(savings_accounts)`).all();
  const hasSaCol = (name) => saCols.some((c) => c.name === name);
  if (!hasSaCol('walletId')) {
    db.exec(`ALTER TABLE savings_accounts ADD COLUMN walletId INTEGER REFERENCES wallets(id);`);
  }
  if (!hasSaCol('idempotencyKey')) {
    db.exec(`ALTER TABLE savings_accounts ADD COLUMN idempotencyKey TEXT;`);
  }
  if (!hasSaCol('updatedAt')) {
    db.exec(`ALTER TABLE savings_accounts ADD COLUMN updatedAt DATETIME;`);
    db.exec(`UPDATE savings_accounts SET updatedAt = COALESCE(createdAt, CURRENT_TIMESTAMP) WHERE updatedAt IS NULL;`);
  }

  // Backfill linked walletId for existing savings accounts without mutating user balances
  db.exec(`
    UPDATE savings_accounts
    SET walletId = COALESCE(
      (
        SELECT st.walletId
        FROM savings_transfers st
        WHERE st.savingsId = savings_accounts.id
          AND st.userId = savings_accounts.userId
        ORDER BY st.date DESC, st.id DESC
        LIMIT 1
      ),
      (
        SELECT w.id
        FROM wallets w
        WHERE w.userId = savings_accounts.userId
          AND w.isDeleted = 0
        ORDER BY CASE WHEN COALESCE(w.status, 'active') = 'active' THEN 0 ELSE 1 END, w.id ASC
        LIMIT 1
      )
    )
    WHERE walletId IS NULL;
  `);

  const stCols = db.prepare(`PRAGMA table_info(savings_transfers)`).all();
  const hasStCol = (name) => stCols.some((c) => c.name === name);
  if (!hasStCol('idempotencyKey')) {
    db.exec(`ALTER TABLE savings_transfers ADD COLUMN idempotencyKey TEXT;`);
  }

  const sgCols = db.prepare(`PRAGMA table_info(saving_goals)`).all();
  const hasSgCol = (name) => sgCols.some((c) => c.name === name);
  if (!hasSgCol('description')) {
    db.exec(`ALTER TABLE saving_goals ADD COLUMN description TEXT;`);
  }
  if (!hasSgCol('isDeleted')) {
    db.exec(`ALTER TABLE saving_goals ADD COLUMN isDeleted INTEGER DEFAULT 0;`);
    db.exec(`UPDATE saving_goals SET isDeleted = 0 WHERE isDeleted IS NULL;`);
  }
  if (!hasSgCol('idempotencyKey')) {
    db.exec(`ALTER TABLE saving_goals ADD COLUMN idempotencyKey TEXT;`);
  }

  const sgtCols = db.prepare(`PRAGMA table_info(saving_transactions)`).all();
  const hasSgtCol = (name) => sgtCols.some((c) => c.name === name);
  if (!hasSgtCol('idempotencyKey')) {
    db.exec(`ALTER TABLE saving_transactions ADD COLUMN idempotencyKey TEXT;`);
  }

  // Normalized Vietnamese-aware name columns & safe partial unique indexes
  const ensureNormalizedNameColumn = (tableName, activeWhere, indexName) => {
    const cols = db.prepare(`PRAGMA table_info(${tableName})`).all();
    if (!cols.some((c) => c.name === 'normalizedName')) {
      db.exec(`ALTER TABLE ${tableName} ADD COLUMN normalizedName TEXT;`);
    }
    const missingRows = db
      .prepare(`SELECT id, name FROM ${tableName} WHERE normalizedName IS NULL OR normalizedName = ''`)
      .all();
    if (missingRows.length > 0) {
      const upd = db.prepare(`UPDATE ${tableName} SET normalizedName = ? WHERE id = ?`);
      for (const row of missingRows) {
        upd.run(normalizeNameKey(row.name), row.id);
      }
    }
    // Only create unique index if no legacy duplicates exist (never breaks existing user DBs)
    const dupRow = db
      .prepare(
        `SELECT userId, normalizedName, COUNT(*) AS cnt
         FROM ${tableName}
         WHERE ${activeWhere} AND normalizedName IS NOT NULL AND normalizedName != ''
         GROUP BY userId, normalizedName
         HAVING cnt > 1
         LIMIT 1`
      )
      .get();
    if (!dupRow) {
      db.exec(
        `CREATE UNIQUE INDEX IF NOT EXISTS ${indexName}
         ON ${tableName}(userId, normalizedName)
         WHERE ${activeWhere} AND normalizedName IS NOT NULL;`
      );
    }
  };

  ensureNormalizedNameColumn('wallets', 'isDeleted = 0', 'idx_wallets_user_normname');
  ensureNormalizedNameColumn('savings_accounts', 'isDeleted = 0', 'idx_savings_accounts_user_normname');
  ensureNormalizedNameColumn('saving_goals', 'COALESCE(isDeleted, 0) = 0', 'idx_saving_goals_user_normname');

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_savings_accounts_wallet ON savings_accounts(walletId);
    CREATE INDEX IF NOT EXISTS idx_saving_goals_wallet ON saving_goals(walletId);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_user_idempotency
      ON transactions(userId, idempotencyKey)
      WHERE idempotencyKey IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_wallet_transfers_user_idempotency
      ON wallet_transfers(userId, idempotencyKey)
      WHERE idempotencyKey IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_savings_accounts_user_idempotency
      ON savings_accounts(userId, idempotencyKey)
      WHERE idempotencyKey IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_savings_transfers_user_idempotency
      ON savings_transfers(userId, idempotencyKey)
      WHERE idempotencyKey IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_saving_goals_user_idempotency
      ON saving_goals(userId, idempotencyKey)
      WHERE idempotencyKey IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_saving_transactions_user_idempotency
      ON saving_transactions(userId, idempotencyKey)
      WHERE idempotencyKey IS NOT NULL;
  `);

  ensurePresetCategories(db);
}

function seedIfNeeded(db) {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount > 0) return;

  const hash = bcrypt.hashSync('123456', 10);

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)'
  );
  insertUser.run('User', 'user@test.com', hash, 'user');

  ensurePresetCategories(db);
}

export function ensurePresetCategories(db) {
  const presetCategories = [
    ['Ăn uống', 'expense'],
    ['Chi tiêu hằng ngày', 'expense'],
    ['Quần áo', 'expense'],
    ['Mỹ phẩm', 'expense'],
    ['Giáo dục', 'expense'],
    ['Phí giao lưu', 'expense'],
    ['Y tế', 'expense'],
    ['Tiền điện', 'expense'],
    ['Đi lại', 'expense'],
    ['Phí liên lạc', 'expense'],
    ['Tiền nhà', 'expense'],
    ['Tiền lương', 'income'],
    ['Tiền phụ cấp', 'income'],
    ['Tiền thưởng', 'income'],
    ['Thu nhập thêm', 'income'],
    ['Đầu tư', 'income'],
    ['Thu nhập khác', 'income'],
    ['Tiền hoàn', 'income'],
  ];

  const users = db.prepare('SELECT id FROM users WHERE isDeleted = 0').all();
  
  const insertCategory = db.prepare('INSERT INTO categories (userId, name, type) VALUES (?, ?, ?)');
  
  users.forEach((user) => {
    presetCategories.forEach(([name, type]) => {
      const hasCategory = db.prepare(
        'SELECT id FROM categories WHERE userId = ? AND LOWER(name) = LOWER(?) AND type = ? LIMIT 1'
      );
      const existed = hasCategory.get(user.id, name, type);
      if (!existed) {
        insertCategory.run(user.id, name, type);
      }
    });
  });
}

export function ensurePresetCategoriesForUser(db, userId) {
  const presetCategories = [
    ['Ăn uống', 'expense'],
    ['Chi tiêu hằng ngày', 'expense'],
    ['Quần áo', 'expense'],
    ['Mỹ phẩm', 'expense'],
    ['Giáo dục', 'expense'],
    ['Phí giao lưu', 'expense'],
    ['Y tế', 'expense'],
    ['Tiền điện', 'expense'],
    ['Đi lại', 'expense'],
    ['Phí liên lạc', 'expense'],
    ['Tiền nhà', 'expense'],
    ['Tiền lương', 'income'],
    ['Tiền phụ cấp', 'income'],
    ['Tiền thưởng', 'income'],
    ['Thu nhập thêm', 'income'],
    ['Đầu tư', 'income'],
    ['Thu nhập khác', 'income'],
    ['Tiền hoàn', 'income'],
  ];

  const insertCategory = db.prepare('INSERT INTO categories (userId, name, type) VALUES (?, ?, ?)');
  
  presetCategories.forEach(([name, type]) => {
    const hasCategory = db.prepare(
      'SELECT id FROM categories WHERE userId = ? AND LOWER(name) = LOWER(?) AND type = ? LIMIT 1'
    );
    const existed = hasCategory.get(userId, name, type);
    if (!existed) {
      insertCategory.run(userId, name, type);
    }
  });
}
