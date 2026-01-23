const { db, tripleWrite } = require('./database');

class Customer {
  // Get all customers with optional search
  static getAll(searchQuery = '') {
    if (searchQuery) {
      // Use FTS5 full-text search
      const stmt = db.prepare(`
        SELECT c.* 
        FROM customers c
        JOIN customers_fts ON customers_fts.rowid = c.id
        WHERE customers_fts MATCH ?
        ORDER BY c.name ASC
      `);
      return stmt.all(searchQuery);
    } else {
      // Return all customers
      const stmt = db.prepare(`
        SELECT * FROM customers ORDER BY name ASC
      `);
      return stmt.all();
    }
  }

  // Get customer by ID with important dates
  static getById(id) {
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
    
    if (!customer) {
      return null;
    }

    // Get important dates
    const dates = db.prepare(`
      SELECT date, occasion FROM customer_dates WHERE customer_id = ? ORDER BY date
    `).all(id);

    customer.important_dates = dates;

    return customer;
  }

  // Create new customer
  static create(customerData) {
    const { name, phone, email, address, city, important_dates } = customerData;
    const created_at = new Date().toISOString();

    return tripleWrite((database) => {
      // Insert customer
      const stmt = database.prepare(`
        INSERT INTO customers (name, phone, email, address, city, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(name, phone, email || null, address || null, city || null, created_at);
      const customerId = result.lastInsertRowid;

      // Insert important dates if provided
      if (important_dates && Array.isArray(important_dates) && important_dates.length > 0) {
        const dateStmt = database.prepare(`
          INSERT INTO customer_dates (customer_id, date, occasion)
          VALUES (?, ?, ?)
        `);

        for (const dateEntry of important_dates) {
          if (dateEntry.date && dateEntry.occasion) {
            dateStmt.run(customerId, dateEntry.date, dateEntry.occasion);
          }
        }
      }

      return this.getById(customerId);
    });
  }

  // Update customer
  static update(id, customerData) {
    const { name, phone, email, address, city, important_dates } = customerData;
    const updated_at = new Date().toISOString();

    return tripleWrite((database) => {
      // Update customer
      const stmt = database.prepare(`
        UPDATE customers 
        SET name = ?, phone = ?, email = ?, address = ?, city = ?, updated_at = ?
        WHERE id = ?
      `);
      
      stmt.run(name, phone, email || null, address || null, city || null, updated_at, id);

      // Delete existing dates
      database.prepare('DELETE FROM customer_dates WHERE customer_id = ?').run(id);

      // Insert new important dates if provided
      if (important_dates && Array.isArray(important_dates) && important_dates.length > 0) {
        const dateStmt = database.prepare(`
          INSERT INTO customer_dates (customer_id, date, occasion)
          VALUES (?, ?, ?)
        `);

        for (const dateEntry of important_dates) {
          if (dateEntry.date && dateEntry.occasion) {
            dateStmt.run(id, dateEntry.date, dateEntry.occasion);
          }
        }
      }

      return this.getById(id);
    });
  }

  // Search customers by name or phone (fallback to LIKE for simple searches)
  static search(query) {
    const searchTerm = `%${query}%`;
    const stmt = db.prepare(`
      SELECT * FROM customers 
      WHERE name LIKE ? OR phone LIKE ?
      ORDER BY name ASC
    `);
    return stmt.all(searchTerm, searchTerm);
  }
}

module.exports = Customer;

