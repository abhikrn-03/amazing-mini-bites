const { db, tripleWrite } = require('./database');

class Order {
  // Helper to calculate profit
  static calculateProfit(totalAmount, costAmount) {
    if (costAmount !== null && costAmount !== undefined && totalAmount !== null) {
      return totalAmount - costAmount;
    }
    return null;
  }

  // Get all orders with customer data
  static getAll(customerId = null) {
    let query = `
      SELECT 
        o.*,
        c.name as customer_name,
        c.phone as customer_phone,
        c.email as customer_email,
        c.address as customer_address,
        c.city as customer_city
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
    `;

    if (customerId) {
      query += ' WHERE o.customer_id = ?';
    }

    query += ' ORDER BY o.delivery_date DESC';

    const stmt = db.prepare(query);
    const orders = customerId ? stmt.all(customerId) : stmt.all();

    // Get items for each order
    return orders.map(order => this.populateOrderItems(order));
  }

  // Get order by ID with customer and items
  static getById(id) {
    const order = db.prepare(`
      SELECT 
        o.*,
        c.name as customer_name,
        c.phone as customer_phone,
        c.email as customer_email,
        c.address as customer_address,
        c.city as customer_city
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      WHERE o.id = ?
    `).get(id);

    if (!order) {
      return null;
    }

    return this.populateOrderItems(order);
  }

  // Helper to populate order items
  static populateOrderItems(order) {
    const items = db.prepare(`
      SELECT item_name, quantity, price
      FROM order_items
      WHERE order_id = ?
    `).all(order.id);

    // Calculate quantity from items
    const quantity = items.reduce((sum, item) => sum + item.quantity, 0);

    return {
      ...order,
      items,
      quantity
    };
  }

  // Create new order
  static create(orderData) {
    const { customer_id, delivery_date, items, delivery_location, notes, status, cost_amount } = orderData;
    
    // Calculate total amount from items
    const total_amount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
    const profit_amount = this.calculateProfit(total_amount, cost_amount);
    const created_at = new Date().toISOString();

    return tripleWrite((database) => {
      // Insert order
      const stmt = database.prepare(`
        INSERT INTO orders (
          customer_id, delivery_date, delivery_location, quantity,
          total_amount, cost_amount, profit_amount, status, notes, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(
        customer_id,
        delivery_date,
        delivery_location,
        quantity,
        total_amount,
        cost_amount || null,
        profit_amount,
        status || 'pending',
        notes || null,
        created_at
      );
      
      const orderId = result.lastInsertRowid;

      // Insert order items
      const itemStmt = database.prepare(`
        INSERT INTO order_items (order_id, item_name, quantity, price)
        VALUES (?, ?, ?, ?)
      `);

      for (const item of items) {
        itemStmt.run(orderId, item.name, item.quantity, item.price);
      }

      return this.getById(orderId);
    });
  }

  // Update order
  static update(id, orderData) {
    const { customer_id, delivery_date, items, delivery_location, notes, status, cost_amount } = orderData;
    
    // Calculate total amount from items
    const total_amount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
    const profit_amount = this.calculateProfit(total_amount, cost_amount);

    return tripleWrite((database) => {
      // Update order
      const stmt = database.prepare(`
        UPDATE orders 
        SET customer_id = ?, delivery_date = ?, delivery_location = ?, quantity = ?,
            total_amount = ?, cost_amount = ?, profit_amount = ?, status = ?, notes = ?
        WHERE id = ?
      `);
      
      stmt.run(
        customer_id,
        delivery_date,
        delivery_location,
        quantity,
        total_amount,
        cost_amount || null,
        profit_amount,
        status || 'pending',
        notes || null,
        id
      );

      // Delete existing items
      database.prepare('DELETE FROM order_items WHERE order_id = ?').run(id);

      // Insert new items
      const itemStmt = database.prepare(`
        INSERT INTO order_items (order_id, item_name, quantity, price)
        VALUES (?, ?, ?, ?)
      `);

      for (const item of items) {
        itemStmt.run(id, item.name, item.quantity, item.price);
      }

      return this.getById(id);
    });
  }

  // Update order status (PATCH)
  static updateStatus(id, status) {
    return tripleWrite((database) => {
      const stmt = database.prepare(`
        UPDATE orders SET status = ? WHERE id = ?
      `);
      stmt.run(status, id);
      return this.getById(id);
    });
  }

  // Update order cost (PATCH)
  static updateCost(id, cost_amount) {
    return tripleWrite((database) => {
      // Get current order to calculate profit
      const order = database.prepare('SELECT total_amount FROM orders WHERE id = ?').get(id);
      const profit_amount = this.calculateProfit(order.total_amount, cost_amount);

      const stmt = database.prepare(`
        UPDATE orders SET cost_amount = ?, profit_amount = ? WHERE id = ?
      `);
      stmt.run(cost_amount, profit_amount, id);
      return this.getById(id);
    });
  }

  // Get orders by date range
  static getByDateRange(startDate, endDate) {
    const stmt = db.prepare(`
      SELECT 
        o.*,
        c.name as customer_name,
        c.phone as customer_phone
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      WHERE o.delivery_date >= ? AND o.delivery_date <= ?
      ORDER BY o.delivery_date ASC
    `);

    const orders = stmt.all(startDate, endDate);
    return orders.map(order => this.populateOrderItems(order));
  }
}

module.exports = Order;

