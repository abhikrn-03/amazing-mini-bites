const Order = require('../models/Order');
const Customer = require('../models/Customer');

// List all orders
exports.listOrders = (req, res) => {
  try {
    const orders = Order.getAll();

    res.render('orders/list', {
      title: 'Orders',
      orders
    });
  } catch (err) {
    console.error('Error listing orders:', err);
    res.status(500).send('Error loading orders');
  }
};

// Show new order form
exports.newOrderForm = (req, res) => {
  try {
    const customers = Customer.getAll();
    const selectedCustomer = req.query.customer || '';

    res.render('orders/new', {
      title: 'New Order',
      customers,
      selectedCustomer
    });
  } catch (err) {
    console.error('Error loading order form:', err);
    res.status(500).send('Error loading order form');
  }
};

// Create new order
exports.createOrder = (req, res) => {
  try {
    const { customer_id, delivery_date, delivery_location, items, notes, status } = req.body;

    // Validate required fields
    if (!customer_id || !delivery_date || !delivery_location || !items || items.length === 0) {
      return res.status(400).json({ error: 'Customer, delivery date, delivery location, and at least one item are required' });
    }

    // Parse items
    const parsedItems = JSON.parse(items);

    const order = Order.create({
      customer_id,
      delivery_date,
      delivery_location,
      items: parsedItems,
      status: status || 'pending',
      notes
    });

    console.log('✅ Order created:', order.id);
    res.redirect('/orders');
  } catch (err) {
    console.error('Error creating order:', err);
    res.status(500).json({ error: 'Error creating order' });
  }
};

// View order details
exports.viewOrder = (req, res) => {
  try {
    const order = Order.getById(req.params.id);
    if (!order) {
      return res.status(404).send('Order not found');
    }

    res.render('orders/view', {
      title: `Order #${order.id}`,
      order
    });
  } catch (err) {
    console.error('Error viewing order:', err);
    res.status(500).send('Error loading order');
  }
};

// Update order status
exports.updateOrderStatus = (req, res) => {
  try {
    const { status } = req.body;
    const order = Order.updateStatus(req.params.id, status);

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json({ success: true, order });
  } catch (err) {
    console.error('Error updating order:', err);
    res.status(500).json({ error: 'Error updating order' });
  }
};

// Show edit order form
exports.editOrderForm = (req, res) => {
  try {
    const order = Order.getById(req.params.id);
    if (!order) {
      return res.status(404).send('Order not found');
    }

    const customers = Customer.getAll();

    res.render('orders/edit', {
      title: 'Edit Order',
      order,
      customers
    });
  } catch (err) {
    console.error('Error loading edit form:', err);
    res.status(500).send('Error loading edit form');
  }
};

// Update order
exports.updateOrder = (req, res) => {
  try {
    const { customer_id, delivery_date, delivery_location, items, notes, status } = req.body;

    // Validate required fields
    if (!customer_id || !delivery_date || !delivery_location || !items || items.length === 0) {
      return res.status(400).json({ error: 'Customer, delivery date, delivery location, and at least one item are required' });
    }

    // Parse items
    const parsedItems = JSON.parse(items);

    const order = Order.update(req.params.id, {
      customer_id,
      delivery_date,
      delivery_location,
      items: parsedItems,
      status: status || 'pending',
      notes
    });

    if (!order) {
      return res.status(404).send('Order not found');
    }

    console.log('✅ Order updated:', order.id);
    res.redirect(`/orders/${order.id}`);
  } catch (err) {
    console.error('Error updating order:', err);
    res.status(500).json({ error: 'Error updating order' });
  }
};

// Update order cost
exports.updateOrderCost = (req, res) => {
  try {
    const { cost_amount } = req.body;
    
    if (cost_amount === undefined || cost_amount === null || cost_amount < 0) {
      return res.status(400).json({ error: 'Valid cost amount is required' });
    }

    const order = Order.updateCost(req.params.id, parseFloat(cost_amount));
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json({ 
      success: true, 
      cost_amount: order.cost_amount,
      profit_amount: order.profit_amount 
    });
  } catch (err) {
    console.error('Error updating order cost:', err);
    res.status(500).json({ error: 'Error updating order cost' });
  }
};
