const Customer = require('../models/Customer');

// Get all customers with optional search
exports.listCustomers = (req, res) => {
  try {
    const query = req.query.query || '';
    const customers = Customer.getAll(query);

    res.render('customers/list', {
      title: 'Customers',
      customers,
      query
    });
  } catch (err) {
    console.error('Error listing customers:', err);
    res.status(500).send('Error loading customers');
  }
};

// Show new customer form
exports.newCustomerForm = (req, res) => {
  res.render('customers/new', { title: 'New Customer' });
};

// Create new customer
exports.createCustomer = (req, res) => {
  try {
    const { name, phone, email, address, city, date_occasions, date_values } = req.body;

    // Basic validation
    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }

    // Process important dates
    const important_dates = [];
    if (date_occasions && date_values) {
      const occasions = Array.isArray(date_occasions) ? date_occasions : [date_occasions];
      const values = Array.isArray(date_values) ? date_values : [date_values];
      
      for (let i = 0; i < occasions.length; i++) {
        if (occasions[i] && values[i]) {
          important_dates.push({
            occasion: occasions[i],
            date: values[i]
          });
        }
      }
    }

    const customer = Customer.create({
      name,
      phone,
      email,
      address,
      city,
      important_dates
    });

    console.log('✅ Customer created:', customer.name);
    res.redirect('/customers');
  } catch (err) {
    console.error('Error creating customer:', err);
    res.status(500).json({ error: 'Error creating customer' });
  }
};

// View customer details
exports.viewCustomer = (req, res) => {
  try {
    const customer = Customer.getById(req.params.id);
    if (!customer) {
      return res.status(404).send('Customer not found');
    }

    res.render('customers/view', {
      title: customer.name,
      customer
    });
  } catch (err) {
    console.error('Error viewing customer:', err);
    res.status(500).send('Error loading customer');
  }
};

// Show edit customer form
exports.editCustomerForm = (req, res) => {
  try {
    const customer = Customer.getById(req.params.id);
    if (!customer) {
      return res.status(404).send('Customer not found');
    }

    res.render('customers/edit', {
      title: 'Edit Customer',
      customer
    });
  } catch (err) {
    console.error('Error loading edit form:', err);
    res.status(500).send('Error loading edit form');
  }
};

// Update customer
exports.updateCustomer = (req, res) => {
  try {
    const { name, phone, email, address, city, date_occasions, date_values } = req.body;

    // Basic validation
    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }

    // Process important dates
    const important_dates = [];
    if (date_occasions && date_values) {
      const occasions = Array.isArray(date_occasions) ? date_occasions : [date_occasions];
      const values = Array.isArray(date_values) ? date_values : [date_values];
      
      for (let i = 0; i < occasions.length; i++) {
        if (occasions[i] && values[i]) {
          important_dates.push({
            occasion: occasions[i],
            date: values[i]
          });
        }
      }
    }

    const customer = Customer.update(req.params.id, {
      name,
      phone,
      email,
      address,
      city,
      important_dates
    });

    if (!customer) {
      return res.status(404).send('Customer not found');
    }

    console.log('✅ Customer updated:', customer.name);
    res.redirect(`/customers/${customer.id}`);
  } catch (err) {
    console.error('Error updating customer:', err);
    res.status(500).json({ error: 'Error updating customer' });
  }
};
