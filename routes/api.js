const express = require('express');
const router = express.Router();
const Customer = require('../models/Customer');
const Order = require('../models/Order');

// Get customers (with search)
router.get('/customers', async (req, res) => {
  try {
    const query = req.query.query || '';
    let customers;

    if (query) {
      customers = await Customer.find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { phone: { $regex: query, $options: 'i' } }
        ]
      }).sort({ name: 1 });
    } else {
      customers = await Customer.find().sort({ name: 1 }).limit(50);
    }

    res.json(customers);
  } catch (err) {
    console.error('API Error - customers:', err);
    res.status(500).json({ error: 'Error fetching customers' });
  }
});

// Create customer
router.post('/customers', async (req, res) => {
  try {
    const { name, phone, email, address, notes } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }

    const customer = new Customer({ name, phone, email, address, notes });
    await customer.save();

    res.status(201).json(customer);
  } catch (err) {
    console.error('API Error - create customer:', err);
    res.status(500).json({ error: 'Error creating customer' });
  }
});

// Get orders (with month filter)
router.get('/orders', async (req, res) => {
  try {
    const { month } = req.query;
    let query = {};

    if (month) {
      // month format: YYYY-MM
      const [year, monthNum] = month.split('-');
      const startDate = new Date(year, monthNum - 1, 1);
      const endDate = new Date(year, monthNum, 0, 23, 59, 59);

      query.delivery_date = {
        $gte: startDate,
        $lte: endDate
      };
    }

    const orders = await Order.find(query)
      .populate('customer_id', 'name phone email address')
      .sort({ delivery_date: 1 });

    res.json(orders);
  } catch (err) {
    console.error('API Error - orders:', err);
    res.status(500).json({ error: 'Error fetching orders' });
  }
});

// Create order
router.post('/orders', async (req, res) => {
  try {
    const { customer_id, delivery_date, items, notes, status } = req.body;

    if (!customer_id || !delivery_date || !items || items.length === 0) {
      return res.status(400).json({ error: 'Customer, delivery date, and items are required' });
    }

    const total_amount = items.reduce((sum, item) => sum + (item.qty * item.price), 0);

    const order = new Order({
      customer_id,
      delivery_date: new Date(delivery_date),
      items,
      total_amount,
      status: status || 'pending',
      notes
    });

    await order.save();
    await order.populate('customer_id', 'name phone email address');

    res.status(201).json(order);
  } catch (err) {
    console.error('API Error - create order:', err);
    res.status(500).json({ error: 'Error creating order' });
  }
});

// Get single order
router.get('/orders/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer_id', 'name phone email address');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(order);
  } catch (err) {
    console.error('API Error - get order:', err);
    res.status(500).json({ error: 'Error fetching order' });
  }
});

module.exports = router;
