const { db, BackupManager } = require('./database');

class DatabaseHealth {
  // Get database health status
  static getHealth() {
    try {
      // Run integrity check
      const integrityResult = db.pragma('integrity_check', { simple: true });
      const isHealthy = integrityResult === 'ok';

      // Get database stats
      const stats = this.getStats();

      return {
        healthy: isHealthy,
        integrity_check: integrityResult,
        stats,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        healthy: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  // Get database statistics
  static getStats() {
    try {
      const customerCount = db.prepare('SELECT COUNT(*) as count FROM customers').get().count;
      const orderCount = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
      const orderItemCount = db.prepare('SELECT COUNT(*) as count FROM order_items').get().count;
      
      // Get total revenue
      const revenueResult = db.prepare(`
        SELECT COALESCE(SUM(total_amount), 0) as total 
        FROM orders 
        WHERE status != 'cancelled'
      `).get();
      
      return {
        customers: customerCount,
        orders: orderCount,
        order_items: orderItemCount,
        total_revenue: revenueResult.total
      };
    } catch (error) {
      return {
        error: error.message
      };
    }
  }

  // Perform backup
  static performBackup() {
    return BackupManager.syncBackups();
  }

  // Perform recovery
  static performRecovery() {
    return BackupManager.performStartupCheck();
  }

  // Verify all databases
  static verifyAllDatabases() {
    const mainDbPath = require('path').join(__dirname, '..', 'amazing-mini-bites.db');
    const backup1Path = require('path').join(__dirname, '..', 'backups', 'backup1.db');
    const backup2Path = require('path').join(__dirname, '..', 'backups', 'backup2.db');

    return {
      main: BackupManager.verifyDatabase(mainDbPath),
      backup1: BackupManager.verifyDatabase(backup1Path),
      backup2: BackupManager.verifyDatabase(backup2Path),
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = DatabaseHealth;
