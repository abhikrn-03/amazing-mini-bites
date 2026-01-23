const express = require('express');
const router = express.Router();
const Customer = require('../models/Customer');
const Order = require('../models/Order');

// Get customers (with search)
router.get('/customers', (req, res) => {
  try {
    const query = req.query.query || '';
    const customers = Customer.getAll(query);

    res.json(customers);
  } catch (err) {
    console.error('API Error - customers:', err);
    res.status(500).json({ error: 'Error fetching customers' });
  }
});

// Create customer
router.post('/customers', (req, res) => {
  try {
    const { name, phone, email, address, city } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }

    const customer = Customer.create({ name, phone, email, address, city });

    res.status(201).json(customer);
  } catch (err) {
    console.error('API Error - create customer:', err);
    res.status(500).json({ error: 'Error creating customer' });
  }
});

// Get orders (with month filter)
router.get('/orders', (req, res) => {
  try {
    const { month, customer_id } = req.query;

    if (month) {
      // month format: YYYY-MM
      const [year, monthNum] = month.split('-');
      const startDate = new Date(year, monthNum - 1, 1).toISOString();
      const endDate = new Date(year, monthNum, 0, 23, 59, 59).toISOString();

      const orders = Order.getByDateRange(startDate, endDate);
      res.json(orders);
    } else if (customer_id) {
      const orders = Order.getAll(customer_id);
      res.json(orders);
    } else {
      const orders = Order.getAll();
      res.json(orders);
    }
  } catch (err) {
    console.error('API Error - orders:', err);
    res.status(500).json({ error: 'Error fetching orders' });
  }
});

// Create order
router.post('/orders', (req, res) => {
  try {
    const { customer_id, delivery_date, delivery_location, items, notes, status } = req.body;

    if (!customer_id || !delivery_date || !delivery_location || !items || items.length === 0) {
      return res.status(400).json({ error: 'Customer, delivery date, delivery location, and items are required' });
    }

    const order = Order.create({
      customer_id,
      delivery_date,
      delivery_location,
      items,
      status: status || 'pending',
      notes
    });

    res.status(201).json(order);
  } catch (err) {
    console.error('API Error - create order:', err);
    res.status(500).json({ error: 'Error creating order' });
  }
});

// Get single order
router.get('/orders/:id', (req, res) => {
  try {
    const order = Order.getById(req.params.id);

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
