const Customer = require('../models/Customer');

// Get all customers with optional search
exports.listCustomers = async (req, res) => {
  try {
    const query = req.query.query || '';
    let customers;

    if (query) {
      // Simple substring search on name and phone
      customers = await Customer.find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { phone: { $regex: query, $options: 'i' } }
        ]
      }).sort({ name: 1 });
    } else {
      customers = await Customer.find().sort({ name: 1 });
    }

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
exports.createCustomer = async (req, res) => {
  try {
    const { name, phone, email, address, notes, date_labels, date_values } = req.body;

    // Basic validation
    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }

    // Process important dates
    const important_dates = [];
    if (date_labels && date_values) {
      const labels = Array.isArray(date_labels) ? date_labels : [date_labels];
      const values = Array.isArray(date_values) ? date_values : [date_values];
      
      for (let i = 0; i < labels.length; i++) {
        if (labels[i] && values[i]) {
          important_dates.push({
            label: labels[i],
            date: new Date(values[i])
          });
        }
      }
    }

    const customer = new Customer({
      name,
      phone,
      email,
      address,
      notes,
      important_dates
    });

    await customer.save();
    console.log('✅ Customer created:', customer.name);
    res.redirect('/customers');
  } catch (err) {
    console.error('Error creating customer:', err);
    res.status(500).json({ error: 'Error creating customer' });
  }
};

// View customer details
exports.viewCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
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
exports.editCustomerForm = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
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
exports.updateCustomer = async (req, res) => {
  try {
    const { name, phone, email, address, notes, date_labels, date_values } = req.body;

    // Basic validation
    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }

    // Process important dates
    const important_dates = [];
    if (date_labels && date_values) {
      const labels = Array.isArray(date_labels) ? date_labels : [date_labels];
      const values = Array.isArray(date_values) ? date_values : [date_values];
      
      for (let i = 0; i < labels.length; i++) {
        if (labels[i] && values[i]) {
          important_dates.push({
            label: labels[i],
            date: new Date(values[i])
          });
        }
      }
    }

    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      {
        name,
        phone,
        email,
        address,
        notes,
        important_dates
      },
      { new: true, runValidators: true }
    );

    if (!customer) {
      return res.status(404).send('Customer not found');
    }

    console.log('✅ Customer updated:', customer.name);
    res.redirect(`/customers/${customer._id}`);
  } catch (err) {
    console.error('Error updating customer:', err);
    res.status(500).json({ error: 'Error updating customer' });
  }
};
