const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'amazing-mini-bites.db');
const BACKUP1_PATH = path.join(__dirname, '..', 'backups', 'backup1.db');
const BACKUP2_PATH = path.join(__dirname, '..', 'backups', 'backup2.db');

// Ensure backups directory exists
const backupsDir = path.join(__dirname, '..', 'backups');
if (!fs.existsSync(backupsDir)) {
  fs.mkdirSync(backupsDir, { recursive: true });
}

// Main database connection
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Backup database connections - will be initialized after schema
let backup1, backup2;

// Initialize schema
function initSchema() {
  // Create customers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      address TEXT,
      city TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT
    );
  `);

  // Create customer_dates table for important dates (normalized)
  db.exec(`
    CREATE TABLE IF NOT EXISTS customer_dates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      occasion TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );
  `);

  // Create index on customer_id for faster lookups
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_customer_dates_customer_id 
    ON customer_dates(customer_id);
  `);

  // Create FTS5 virtual table for customer text search
  db.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS customers_fts USING fts5(
      name, 
      phone, 
      content=customers, 
      content_rowid=id
    );
  `);

  // Create triggers to keep FTS table in sync
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS customers_fts_insert AFTER INSERT ON customers BEGIN
      INSERT INTO customers_fts(rowid, name, phone) VALUES (new.id, new.name, new.phone);
    END;
  `);

  db.exec(`
    CREATE TRIGGER IF NOT EXISTS customers_fts_update AFTER UPDATE ON customers BEGIN
      UPDATE customers_fts SET name = new.name, phone = new.phone WHERE rowid = new.id;
    END;
  `);

  db.exec(`
    CREATE TRIGGER IF NOT EXISTS customers_fts_delete AFTER DELETE ON customers BEGIN
      DELETE FROM customers_fts WHERE rowid = old.id;
    END;
  `);

  // Create orders table
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      delivery_date TEXT NOT NULL,
      delivery_location TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity >= 1),
      total_amount REAL NOT NULL CHECK(total_amount >= 0),
      cost_amount REAL CHECK(cost_amount >= 0),
      profit_amount REAL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'in-progress', 'completed', 'cancelled')),
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );
  `);

  // Create indexes for orders
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_orders_delivery_date ON orders(delivery_date);
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
  `);

  // Create order_items table (normalized items array)
  db.exec(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      item_name TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity >= 1),
      price REAL NOT NULL CHECK(price >= 0),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );
  `);

  // Create index on order_id for faster lookups
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
  `);

  console.log('✅ Database schema initialized successfully');
}

// BackupManager class for handling backup operations
class BackupManager {
  static syncBackups() {
    try {
      console.log('🔄 Starting backup synchronization...');
      
      // Use the SQLite backup API correctly
      db.backup(BACKUP1_PATH);
      console.log('✅ Backup1 synchronized');

      db.backup(BACKUP2_PATH);
      console.log('✅ Backup2 synchronized');

      return { success: true, message: 'Backups synchronized successfully' };
    } catch (error) {
      console.error('❌ Backup synchronization failed:', error);
      return { success: false, error: error.message };
    }
  }

  static verifyDatabase(dbPath) {
    try {
      const testDb = new Database(dbPath, { readonly: true });
      const result = testDb.pragma('integrity_check', { simple: true });
      testDb.close();
      return result === 'ok';
    } catch (error) {
      console.error(`❌ Database verification failed for ${dbPath}:`, error);
      return false;
    }
  }

  static restoreFromBackup(backupPath) {
    try {
      console.log(`🔄 Restoring database from ${backupPath}...`);
      
      // Close main database
      db.close();
      
      // Copy backup to main database
      fs.copyFileSync(backupPath, DB_PATH);
      
      console.log('✅ Database restored successfully');
      return { success: true, message: 'Database restored successfully' };
    } catch (error) {
      console.error('❌ Database restoration failed:', error);
      return { success: false, error: error.message };
    }
  }

  static performStartupCheck() {
    console.log('🔍 Performing startup database health check...');

    const mainDbHealthy = this.verifyDatabase(DB_PATH);

    if (!mainDbHealthy) {
      console.warn('⚠️  Main database integrity check failed, attempting recovery...');

      // Try backup1
      if (fs.existsSync(BACKUP1_PATH) && this.verifyDatabase(BACKUP1_PATH)) {
        console.log('✅ Backup1 is healthy, restoring...');
        return this.restoreFromBackup(BACKUP1_PATH);
      }

      // Try backup2
      if (fs.existsSync(BACKUP2_PATH) && this.verifyDatabase(BACKUP2_PATH)) {
        console.log('✅ Backup2 is healthy, restoring...');
        return this.restoreFromBackup(BACKUP2_PATH);
      }

      console.error('❌ All databases are corrupted. Manual intervention required.');
      return { success: false, error: 'All databases corrupted' };
    }

    console.log('✅ Main database is healthy');
    
    // Sync backups if main database is healthy
    this.syncBackups();
    
    return { success: true, message: 'Database healthy' };
  }
}

// Triple-write helper function - uses transaction and then syncs to backups
function tripleWrite(operation) {
  const transaction = db.transaction(() => {
    const result = operation(db);
    return result;
  });

  const result = transaction();
  
  // After successful transaction, sync to backups
  try {
    db.backup(BACKUP1_PATH);
    db.backup(BACKUP2_PATH);
  } catch (error) {
    console.error('⚠️  Warning: Backup sync failed:', error.message);
    // Don't fail the operation if backup fails
  }
  
  return result;
}

// Graceful shutdown
function closeConnections() {
  try {
    db.close();
    console.log('✅ All database connections closed');
  } catch (error) {
    console.error('❌ Error closing database connections:', error);
  }
}

// Initialize everything
initSchema();

// Sync schema to backups
BackupManager.syncBackups();

module.exports = {
  db,
  tripleWrite,
  BackupManager,
  closeConnections
};
