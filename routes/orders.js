const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');

// List all orders
router.get('/', orderController.listOrders);

// Show new order form
router.get('/new', orderController.newOrderForm);

// Create new order
router.post('/', orderController.createOrder);

// View order details
router.get('/:id', orderController.viewOrder);

// Show edit order form
router.get('/:id/edit', orderController.editOrderForm);

// Update order
router.post('/:id', orderController.updateOrder);

// Update order status
router.patch('/:id/status', orderController.updateOrderStatus);

// Update order cost
router.patch('/:id/cost', orderController.updateOrderCost);

module.exports = router;
