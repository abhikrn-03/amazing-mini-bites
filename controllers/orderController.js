const Order = require('../models/Order');
const Customer = require('../models/Customer');

// List all orders
exports.listOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('customer_id', 'name phone')
      .sort({ delivery_date: 1 });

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
exports.newOrderForm = async (req, res) => {
  try {
    const customers = await Customer.find().sort({ name: 1 });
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
exports.createOrder = async (req, res) => {
  try {
    const { customer_id, delivery_date, items, notes, status } = req.body;

    // Validate required fields
    if (!customer_id || !delivery_date || !items || items.length === 0) {
      return res.status(400).json({ error: 'Customer, delivery date, and at least one item are required' });
    }

    // Calculate total
    const parsedItems = JSON.parse(items);
    const total_amount = parsedItems.reduce((sum, item) => {
      return sum + (item.qty * item.price);
    }, 0);

    const order = new Order({
      customer_id,
      delivery_date: new Date(delivery_date),
      items: parsedItems,
      total_amount,
      status: status || 'pending',
      notes
    });

    await order.save();
    console.log('✅ Order created:', order._id);
    res.redirect('/orders');
  } catch (err) {
    console.error('Error creating order:', err);
    res.status(500).json({ error: 'Error creating order' });
  }
};

// View order details
exports.viewOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('customer_id');
    if (!order) {
      return res.status(404).send('Order not found');
    }

    res.render('orders/view', {
      title: `Order #${order._id.toString().slice(-6)}`,
      order
    });
  } catch (err) {
    console.error('Error viewing order:', err);
    res.status(500).send('Error loading order');
  }
};

// Update order status
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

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
exports.editOrderForm = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('customer_id');
    if (!order) {
      return res.status(404).send('Order not found');
    }

    const customers = await Customer.find().sort({ name: 1 });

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
exports.updateOrder = async (req, res) => {
  try {
    const { customer_id, delivery_date, items, notes, status } = req.body;

    // Validate required fields
    if (!customer_id || !delivery_date || !items || items.length === 0) {
      return res.status(400).json({ error: 'Customer, delivery date, and at least one item are required' });
    }

    // Calculate total
    const parsedItems = JSON.parse(items);
    const total_amount = parsedItems.reduce((sum, item) => {
      return sum + (item.qty * item.price);
    }, 0);

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        customer_id,
        delivery_date: new Date(delivery_date),
        items: parsedItems,
        total_amount,
        status: status || 'pending',
        notes
      },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).send('Order not found');
    }

    console.log('✅ Order updated:', order._id);
    res.redirect(`/orders/${order._id}`);
  } catch (err) {
    console.error('Error updating order:', err);
    res.status(500).json({ error: 'Error updating order' });
  }
};

// Update order cost
exports.updateOrderCost = async (req, res) => {
  try {
    const { cost_amount } = req.body;
    
    if (cost_amount === undefined || cost_amount === null || cost_amount < 0) {
      return res.status(400).json({ error: 'Valid cost amount is required' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    order.cost_amount = parseFloat(cost_amount);
    order.profit_amount = order.total_amount - order.cost_amount;
    await order.save();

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
