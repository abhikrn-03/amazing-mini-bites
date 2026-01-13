const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');

// List all customers (with optional search)
router.get('/', customerController.listCustomers);

// Show new customer form
router.get('/new', customerController.newCustomerForm);

// Create new customer
router.post('/', customerController.createCustomer);

// View customer details
router.get('/:id', customerController.viewCustomer);

// Show edit customer form
router.get('/:id/edit', customerController.editCustomerForm);

// Update customer
router.post('/:id', customerController.updateCustomer);

module.exports = router;
